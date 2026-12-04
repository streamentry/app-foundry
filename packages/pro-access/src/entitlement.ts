/**
 * Pure entitlement rules shared by Tini subscription apps.
 * No device, store or network dependencies so it can be unit tested in Node.
 */

export interface ProPlanConfig {
  /** Store product id for the monthly auto-renewing subscription. */
  readonly monthlyProductId: string;
  /** Store product id for the annual auto-renewing subscription. */
  readonly annualProductId: string;
  /** How many tracked assets (systems, rigs, boats, animals…) the free tier allows. */
  readonly freeAssetLimit: number;
}

export interface StoreSubscriptionSnapshot {
  readonly productId: string;
  readonly isActive: boolean;
  /** Unix ms when the store says the period ends, when known. */
  readonly expiresAt?: number | null;
}

export interface CachedEntitlement {
  readonly isPro: boolean;
  /** Unix ms when this cached answer was confirmed with the store. */
  readonly checkedAt: number;
  /** Unix ms after which the cached answer must not be trusted offline. */
  readonly validUntil: number;
  readonly productId: string | null;
}

export type EntitlementSource = 'store' | 'cache' | 'none';

export interface Entitlement {
  readonly isPro: boolean;
  readonly source: EntitlementSource;
  readonly productId: string | null;
}

/** Offline grace when the store cannot be reached and no expiry is known. */
export const OFFLINE_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

export function productIds(plan: ProPlanConfig): readonly string[] {
  return [plan.monthlyProductId, plan.annualProductId];
}

export function assertPlan(plan: ProPlanConfig): ProPlanConfig {
  const ids = productIds(plan);
  if (ids.some((id) => !/^[a-z0-9][a-z0-9._]{2,99}$/.test(id))) {
    throw new RangeError('Product ids must be lowercase store identifiers');
  }
  if (plan.monthlyProductId === plan.annualProductId) throw new RangeError('Monthly and annual products must differ');
  if (!Number.isInteger(plan.freeAssetLimit) || plan.freeAssetLimit < 1) {
    throw new RangeError('Free tier must allow at least one asset');
  }
  return plan;
}

/** The store's answer wins when we have one; otherwise an unexpired cache; otherwise free. */
export function resolveEntitlement(
  plan: ProPlanConfig,
  storeSubscriptions: readonly StoreSubscriptionSnapshot[] | null,
  cached: CachedEntitlement | null,
  now: number,
): Entitlement {
  if (storeSubscriptions) {
    const ids = productIds(plan);
    const active = storeSubscriptions.find(
      (sub) => sub.isActive && ids.includes(sub.productId) && (sub.expiresAt == null || sub.expiresAt > now),
    );
    return { isPro: Boolean(active), source: 'store', productId: active?.productId ?? null };
  }
  if (cached && cached.isPro && cached.validUntil > now && cached.checkedAt <= now) {
    return { isPro: true, source: 'cache', productId: cached.productId };
  }
  return { isPro: false, source: 'none', productId: null };
}

/** Build the cache record to persist after a successful store check. */
export function cacheFromStore(
  plan: ProPlanConfig,
  storeSubscriptions: readonly StoreSubscriptionSnapshot[],
  now: number,
): CachedEntitlement {
  const resolved = resolveEntitlement(plan, storeSubscriptions, null, now);
  const active = storeSubscriptions.find((sub) => sub.productId === resolved.productId);
  const expiry = active?.expiresAt;
  const validUntil = resolved.isPro
    ? Math.min(expiry != null && expiry > now ? expiry : now + OFFLINE_GRACE_MS, now + OFFLINE_GRACE_MS * 10)
    : now;
  return { isPro: resolved.isPro, checkedAt: now, validUntil, productId: resolved.productId };
}

export function parseCachedEntitlement(raw: string | null): CachedEntitlement | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const v = value as Record<string, unknown>;
    if (typeof v.isPro !== 'boolean' || typeof v.checkedAt !== 'number' || typeof v.validUntil !== 'number') return null;
    if (!Number.isFinite(v.checkedAt) || !Number.isFinite(v.validUntil)) return null;
    const productId = typeof v.productId === 'string' ? v.productId : null;
    return { isPro: v.isPro, checkedAt: v.checkedAt, validUntil: v.validUntil, productId };
  } catch {
    return null;
  }
}

export type AssetGate = { readonly allowed: true } | { readonly allowed: false; readonly reason: 'free-limit' };

/** Free users can keep and log against every existing asset; only adding beyond the limit is gated. */
export function canAddAsset(plan: ProPlanConfig, existingAssets: number, isPro: boolean): AssetGate {
  if (!Number.isInteger(existingAssets) || existingAssets < 0) throw new RangeError('Asset count must be a whole number');
  if (isPro || existingAssets < plan.freeAssetLimit) return { allowed: true };
  return { allowed: false, reason: 'free-limit' };
}
