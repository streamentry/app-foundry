import { EMPTY_SHOP, addAction, addBatch, saveProduct, saveSection } from '../src/domain/shop.ts';

export const section = (id, order, extra = {}) => ({
  id,
  name: id,
  order,
  retired: false,
  createdAt: order,
  ...extra,
});
export const product = (id, sectionId, leadDays, priceMinor = null, extra = {}) => ({
  id,
  name: id,
  sectionId,
  leadDays,
  priceMinor,
  retired: false,
  createdAt: 1,
  ...extra,
});

/** Dairy (walked first) with milk (3 days, 1.20) and yoghurt (8 days, 0.90); Dry with rice (30 days, no price). */
export function shopOf() {
  let s = EMPTY_SHOP;
  s = saveSection(s, section('Dairy', 1));
  s = saveSection(s, section('Dry', 2));
  s = saveProduct(s, product('milk', 'Dairy', 3, 120));
  s = saveProduct(s, product('yoghurt', 'Dairy', 8, 90));
  s = saveProduct(s, product('rice', 'Dry', 30));
  return s;
}

export const at = (day, hour = 9, minute = 0) => new Date(`${day}T00:00:00`).setHours(hour, minute);

let n = 0;
export function batch(s, id, productId, date, qty, addedDay = '2026-12-01', extra = {}) {
  n += 1;
  const price = s.products.find((p) => p.id === productId)?.priceMinor ?? null;
  return addBatch(s, {
    id,
    productId,
    date,
    qty,
    priceMinor: price,
    addedAt: at(addedDay) + n,
    addedDay,
    ...extra,
  });
}

export function act(s, batchId, kind, day, left, pct = 0, step = null) {
  n += 1;
  return addAction(s, { id: `a${n}`, batchId, kind, day, at: at(day, 10) + n, left, pct, step });
}
