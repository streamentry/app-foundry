import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assertPlan, cacheFromStore, canAddAsset, OFFLINE_GRACE_MS, parseCachedEntitlement, resolveEntitlement,
} from '../src/entitlement.ts';

const plan = { monthlyProductId: 'acrefolio.pro.monthly', annualProductId: 'acrefolio.pro.annual', freeAssetLimit: 1 };
const now = Date.UTC(2026, 11, 4);

test('plan validation rejects unsafe or duplicate ids and zero free assets', () => {
  assert.doesNotThrow(() => assertPlan(plan));
  assert.throws(() => assertPlan({ ...plan, annualProductId: plan.monthlyProductId }), RangeError);
  assert.throws(() => assertPlan({ ...plan, monthlyProductId: 'Bad Id' }), RangeError);
  assert.throws(() => assertPlan({ ...plan, freeAssetLimit: 0 }), RangeError);
});

test('store answer wins over cache, including revocation', () => {
  const cache = { isPro: true, checkedAt: now - 1000, validUntil: now + 1e9, productId: plan.monthlyProductId };
  assert.deepEqual(resolveEntitlement(plan, [], cache, now), { isPro: false, source: 'store', productId: null });
  const active = [{ productId: plan.annualProductId, isActive: true, expiresAt: now + 1000 }];
  assert.equal(resolveEntitlement(plan, active, null, now).productId, plan.annualProductId);
});

test('foreign, inactive and expired subscriptions do not unlock Pro', () => {
  const subs = [
    { productId: 'other.app.pro', isActive: true },
    { productId: plan.monthlyProductId, isActive: false },
    { productId: plan.annualProductId, isActive: true, expiresAt: now - 1 },
  ];
  assert.equal(resolveEntitlement(plan, subs, null, now).isPro, false);
});

test('offline cache is honoured only until it expires and never from the future', () => {
  const cache = { isPro: true, checkedAt: now - 1000, validUntil: now + 1000, productId: plan.monthlyProductId };
  assert.equal(resolveEntitlement(plan, null, cache, now).source, 'cache');
  assert.equal(resolveEntitlement(plan, null, { ...cache, validUntil: now }, now).isPro, false);
  assert.equal(resolveEntitlement(plan, null, { ...cache, checkedAt: now + 5 }, now).isPro, false);
  assert.equal(resolveEntitlement(plan, null, null, now).source, 'none');
});

test('cache validity uses store expiry, else bounded grace', () => {
  const withExpiry = cacheFromStore(plan, [{ productId: plan.monthlyProductId, isActive: true, expiresAt: now + 5000 }], now);
  assert.equal(withExpiry.validUntil, now + 5000);
  const noExpiry = cacheFromStore(plan, [{ productId: plan.monthlyProductId, isActive: true }], now);
  assert.equal(noExpiry.validUntil, now + OFFLINE_GRACE_MS);
  const free = cacheFromStore(plan, [], now);
  assert.equal(free.isPro, false);
  assert.equal(free.validUntil, now);
});

test('parsing tolerates corrupt storage', () => {
  assert.equal(parseCachedEntitlement(null), null);
  assert.equal(parseCachedEntitlement('{not json'), null);
  assert.equal(parseCachedEntitlement('{"isPro":"yes","checkedAt":1,"validUntil":2}'), null);
  assert.deepEqual(parseCachedEntitlement('{"isPro":true,"checkedAt":1,"validUntil":2}'), { isPro: true, checkedAt: 1, validUntil: 2, productId: null });
});

test('free tier allows one asset and never blocks existing ones', () => {
  assert.deepEqual(canAddAsset(plan, 0, false), { allowed: true });
  assert.deepEqual(canAddAsset(plan, 1, false), { allowed: false, reason: 'free-limit' });
  assert.deepEqual(canAddAsset(plan, 7, true), { allowed: true });
  assert.throws(() => canAddAsset(plan, -1, false), RangeError);
});
