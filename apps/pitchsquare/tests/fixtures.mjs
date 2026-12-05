import { makeJob, makeLine, makePlane, makePriceItem, DEFAULT_SETTINGS } from '../src/domain/model.ts';

export const job = makeJob({
  id: 'j1', client: 'Dana Roe', address: '12 Elm Street', date: '2026-12-05', units: 'imperial',
  wasteBp: 1000, bundlesTenths: 30, taxBp: 825, validDays: 30, notes: '',
  eavesT: 6000, rakesT: 3600, ridgesT: 2400, hipsT: 1200, valleysT: 600,
});

// 30 ft x 20 ft at 6 in 12, twice.
export const planes = [
  makePlane({ id: 'p1', jobId: 'j1', name: 'Front', lengthT: 3600, widthT: 2400, rise: 6, position: 0 }),
  makePlane({ id: 'p2', jobId: 'j1', name: 'Back', lengthT: 3600, widthT: 2400, rise: 6, position: 1 }),
];

const L = (id, name, unit, measure, unitPriceCents, qtyCenti, position) =>
  makeLine({ id, jobId: 'j1', name, unit, measure, unitPriceCents, qtyCenti, position });

export const lines = [
  L('l1', 'Shingles', 'square', 'squaresWaste', 12000, null, 0),
  L('l2', 'Starter', 'linearFoot', 'starter', 150, null, 1),
  L('l3', 'Bundles', 'bundle', 'bundles', 3499, null, 2),
  L('l4', 'Labour', 'lumpSum', 'none', 250000, null, 3),
  L('l5', 'Vents', 'each', 'none', 1999, 350, 4),
  L('l6', 'Flashing', 'each', 'none', null, null, 5),
];

export const items = [
  makePriceItem({ id: 'i1', name: 'Shingles', unit: 'square', measure: 'squaresWaste', priceCents: 12000, position: 0 }),
  makePriceItem({ id: 'i2', name: 'Drip edge', unit: 'linearFoot', measure: 'eavesRakes', priceCents: null, position: 1 }),
];

export const settings = { ...DEFAULT_SETTINGS, businessName: 'Roe Roofing', businessContact: '555-0100' };
