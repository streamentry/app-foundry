import { createInspection, makeLine, makeSettings } from '../src/domain/index.ts';

export const TODAY = '2026-12-05';

export const settings = makeSettings({
  businessName: 'Rivera Mobile Repair', businessContact: '555-0100', laborRateMinor: 12_000, defaultMarkupBps: 2_500,
  currency: 'USD', odometerUnit: 'mi', onboarded: true,
});

export const vehicleFields = (extra = {}) => ({
  customerName: 'D. Okafor', phone: '(555) 010-0199', year: 2019, make: 'Honda', model: 'Civic', plate: 'ABC 123',
  vin: '', odometer: 84_200, notes: '', inspectedOn: TODAY, taxBps: 0, ...extra,
});

/** A new inspection with its ten starter systems. */
export const fresh = (nextNumber = 1, extra = {}, id = 'ins1') => createInspection(nextNumber, vehicleFields(extra), settings, TODAY, id);

export const laborLine = (extra = {}) => makeLine({
  id: 'l1', inspectionId: 'ins1', itemId: 'ins1_s0', position: 0, description: 'Front pads', kind: 'labor', minutes: 90, rateMinor: 12_000,
  qtyHundredths: 0, unitMinor: 0, markupBps: 0, decision: 'pending', record: null, ...extra,
});

export const partLine = (extra = {}) => makeLine({
  id: 'l2', inspectionId: 'ins1', itemId: 'ins1_s0', position: 1, description: 'Pad set', kind: 'part', minutes: 0, rateMinor: 0,
  qtyHundredths: 250, unitMinor: 1_000, markupBps: 2_500, decision: 'pending', record: null, ...extra,
});

export const feeLine = (extra = {}) => makeLine({
  id: 'l3', inspectionId: 'ins1', itemId: null, position: 2, description: 'Shop supplies', kind: 'fee', minutes: 0, rateMinor: 0,
  qtyHundredths: 100, unitMinor: 3_500, markupBps: 0, decision: 'pending', record: null, ...extra,
});

export const record = (extra = {}) => ({ name: 'D. Okafor', date: TODAY, method: 'inPerson', note: '', ...extra });
