import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useIAP, type ProductSubscription, type Purchase } from 'expo-iap';
import {
  assertPlan,
  cacheFromStore,
  parseCachedEntitlement,
  productIds,
  resolveEntitlement,
  type CachedEntitlement,
  type Entitlement,
  type ProPlanConfig,
  type StoreSubscriptionSnapshot,
} from './entitlement';

/** Where the app keeps the last confirmed entitlement (e.g. its SQLite preferences table). */
export interface EntitlementStorage {
  read: () => Promise<string | null>;
  write: (value: string) => Promise<void>;
}

export type PlanTerm = 'monthly' | 'annual';

export interface ProOffer {
  readonly term: PlanTerm;
  readonly productId: string;
  readonly displayPrice: string;
}

export type ProStatus = 'loading' | 'ready' | 'store-unavailable';

export interface ProAccess {
  readonly status: ProStatus;
  readonly entitlement: Entitlement;
  readonly isPro: boolean;
  readonly offers: readonly ProOffer[];
  readonly busy: boolean;
  readonly error: string | null;
  purchase: (term: PlanTerm) => Promise<void>;
  restore: () => Promise<void>;
  clearError: () => void;
}

function messageFrom(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'The store could not complete that request. Please try again.';
}

function isUserCancel(error: unknown): boolean {
  const code = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined;
  return typeof code === 'string' && code.toLowerCase().includes('cancel');
}

function offerFor(term: PlanTerm, plan: ProPlanConfig, products: readonly ProductSubscription[]): ProOffer | null {
  const productId = term === 'monthly' ? plan.monthlyProductId : plan.annualProductId;
  const product = products.find((p) => p.id === productId);
  return product ? { term, productId, displayPrice: product.displayPrice } : null;
}

function androidOfferToken(product: ProductSubscription | undefined): string | null {
  const offers = (product as { subscriptionOffers?: { offerTokenAndroid?: string | null }[] } | undefined)?.subscriptionOffers;
  return offers?.find((o) => typeof o.offerTokenAndroid === 'string')?.offerTokenAndroid ?? null;
}

/**
 * On-device StoreKit / Play Billing access. Purchases are confirmed by the store on
 * the device only; there is no server, account or analytics.
 */
export function useProAccess(planInput: ProPlanConfig, storage: EntitlementStorage): ProAccess {
  const plan = useMemo(() => assertPlan(planInput), [planInput]);
  const ids = useMemo(() => [...productIds(plan)], [plan]);
  const [cached, setCached] = useState<CachedEntitlement | null>(null);
  const [storeSnapshot, setStoreSnapshot] = useState<StoreSubscriptionSnapshot[] | null>(null);
  const [status, setStatus] = useState<ProStatus>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const storageRef = useRef(storage);
  storageRef.current = storage;

  const iap = useIAP({
    onPurchaseSuccess: (purchase: Purchase) => {
      void (async () => {
        try {
          await iap.finishTransaction({ purchase, isConsumable: false });
          await iap.getActiveSubscriptions(ids);
        } catch (e: unknown) {
          setError(messageFrom(e));
        } finally {
          setBusy(false);
        }
      })();
    },
    onPurchaseError: (e) => {
      setBusy(false);
      if (!isUserCancel(e)) setError(messageFrom(e));
    },
    onError: (e) => setError(messageFrom(e)),
  });

  useEffect(() => {
    let alive = true;
    storageRef.current
      .read()
      .then((raw) => { if (alive) setCached(parseCachedEntitlement(raw)); })
      .catch(() => { if (alive) setCached(null); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!iap.connected) {
      const timer = setTimeout(() => setStatus((s) => (s === 'loading' ? 'store-unavailable' : s)), 8000);
      return () => clearTimeout(timer);
    }
    let alive = true;
    (async () => {
      try {
        await iap.fetchProducts({ skus: ids, type: 'subs' });
        await iap.getActiveSubscriptions(ids);
        if (alive) setStatus('ready');
      } catch (e: unknown) {
        if (alive) { setStatus('store-unavailable'); setError(messageFrom(e)); }
      }
    })();
    return () => { alive = false; };
  }, [iap.connected, ids]);

  useEffect(() => {
    if (status !== 'ready') return;
    const snapshot: StoreSubscriptionSnapshot[] = iap.activeSubscriptions.map((s) => ({
      productId: s.productId,
      isActive: s.isActive,
      expiresAt: s.expirationDateIOS ?? null,
    }));
    setStoreSnapshot(snapshot);
    const next = cacheFromStore(plan, snapshot, Date.now());
    setCached(next);
    storageRef.current.write(JSON.stringify(next)).catch(() => undefined);
  }, [iap.activeSubscriptions, plan, status]);

  const entitlement = useMemo(
    () => resolveEntitlement(plan, storeSnapshot, cached, Date.now()),
    [plan, storeSnapshot, cached],
  );

  const offers = useMemo(
    () => (['monthly', 'annual'] as const)
      .map((term) => offerFor(term, plan, iap.subscriptions))
      .filter((o): o is ProOffer => o !== null),
    [plan, iap.subscriptions],
  );

  const purchase = useCallback(async (term: PlanTerm) => {
    const sku = term === 'monthly' ? plan.monthlyProductId : plan.annualProductId;
    setError(null);
    setBusy(true);
    try {
      if (Platform.OS === 'android') {
        const token = androidOfferToken(iap.subscriptions.find((p) => p.id === sku));
        if (!token) throw new Error('This plan is not available from Google Play right now.');
        await iap.requestPurchase({ type: 'subs', request: { google: { skus: [sku], subscriptionOffers: [{ sku, offerToken: token }] } } });
      } else {
        await iap.requestPurchase({ type: 'subs', request: { apple: { sku } } });
      }
    } catch (e: unknown) {
      setBusy(false);
      if (!isUserCancel(e)) setError(messageFrom(e));
    }
  }, [iap, plan]);

  const restore = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      await iap.restorePurchases();
      await iap.getActiveSubscriptions(ids);
      setStatus('ready');
    } catch (e: unknown) {
      setError(messageFrom(e));
    } finally {
      setBusy(false);
    }
  }, [iap, ids]);

  return {
    status,
    entitlement,
    isPro: entitlement.isPro,
    offers,
    busy,
    error,
    purchase,
    restore,
    clearError: () => setError(null),
  };
}
