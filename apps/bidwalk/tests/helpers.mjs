import { addRoom, createBid, upsertLine } from '../src/domain/index.ts';

export const TODAY = '2026-12-05';

export const newBidInput = (extra = {}) => ({
  id: 'b1', title: 'Maple St remodel', client: 'R. Alvarez', address: '12 Maple St', currency: 'USD',
  markupBps: 1000, contingencyBps: 500, taxBps: 825, notes: '', ...extra,
});

export const line = (id, description, qtyHundredths, unitCostMinor, extra = {}) => ({
  id, description, category: 'other', qtyHundredths, unit: 'ea', unitCostMinor, allowanceMinor: null, selection: null, ...extra,
});

export const selection = (actualMinor, item = 'Shaker oak', selectedOn = TODAY) => ({ item, actualMinor, selectedOn });

/**
 * Hand-computed sample (USD):
 *   Kitchen: demo 2.5 x 120.00 = 300.00; cabinets 1 x 4,000.00 = 4,000.00 (allowance 4,000.00);
 *            tape 1.5 x 3.33 = 4.995 -> 5.00.            Kitchen = 4,305.00
 *   Bath:    tile 3 x 1,234.56 = 3,703.68; caulk 0.33 x 0.50 = 0.165 -> 0.17.   Bath = 3,703.85
 *   Subtotal 8,008.85. Markup 10% = 800.885 -> 800.89. Contingency 5% of 8,809.74 = 440.487 -> 440.49.
 *   Tax 8.25% of 9,250.23 = 763.143975 -> 763.14. Total 10,013.37.
 */
export function sampleBid(extra = {}, input = {}) {
  let { bid } = createBid(1, newBidInput(input), TODAY);
  bid = addRoom(bid, { id: 'r1', kind: 'kitchen', name: 'Kitchen', lines: [] });
  bid = addRoom(bid, { id: 'r2', kind: 'bath', name: 'Bath', lines: [] });
  bid = upsertLine(bid, 'r1', line('l1', 'Demo', 250, 12_000, { category: 'demo', unit: 'hr' }));
  bid = upsertLine(bid, 'r1', line('l2', 'Cabinets', 100, 400_000, { category: 'fixtures', allowanceMinor: 400_000 }));
  bid = upsertLine(bid, 'r1', line('l3', 'Tape', 150, 333, { unit: 'm' }));
  bid = upsertLine(bid, 'r2', line('l4', 'Tile', 300, 123_456, { category: 'finish', unit: 'm2' }));
  bid = upsertLine(bid, 'r2', line('l5', 'Caulk', 33, 50));
  return { ...bid, ...extra };
}
