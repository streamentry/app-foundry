import {
  approveChangeOrder, createChangeOrder, makeProject, rejectChangeOrder, sendChangeOrder,
} from '../src/domain/index.ts';

export const TODAY = '2026-12-05';

export const project = (extra = {}) => makeProject({
  id: 'p1', name: 'Maple St kitchen', client: 'R. Alvarez', address: '12 Maple St', currency: 'USD',
  originalMinor: 25_000_000, nextNumber: 1, notes: '', ...extra,
});

export const line = (id, description, qtyHundredths, unitPriceMinor, unit = 'ea') => ({ id, description, qtyHundredths, unit, unitPriceMinor });

/** Two lines: 2.5 x 120.00 = 300.00 and 1.5 x 3.33 = 4.995 -> 5.00. Subtotal 305.00, tax 8.25% = 25.1625 -> 25.16. */
export const sampleInput = (extra = {}) => ({
  id: 'co-a', title: 'Add outlet', description: 'Extra circuit', reason: 'clientRequest', isCredit: false,
  timeImpactDays: 2, taxBps: 825, lines: [line('l1', 'Labour', 250, 12_000, 'hr'), line('l2', 'Cable', 150, 333, 'm')], ...extra,
});

export const draft = (extra = {}, proj = project()) => createChangeOrder(proj, sampleInput(extra), TODAY).co;
export const sent = (extra = {}) => sendChangeOrder(draft(extra), TODAY);
export const approval = { approverName: 'R. Alvarez', approvedOn: TODAY, method: 'inPerson', note: 'On site' };
export const approved = (extra = {}) => approveChangeOrder(sent(extra), approval);
export const rejected = (extra = {}) => rejectChangeOrder(sent(extra), TODAY, 'Too costly');
