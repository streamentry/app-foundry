import { makeEntry, makeEquipment, makeReading, makeServiceItem, makeVessel } from '../src/domain/vessel.ts';

export const vessel = makeVessel({ id: 'v1', name: 'Sea Otter', type: 'powerboat', registration: 'FL 1234 AB', notes: '', checklistStarted: '2026-03-01' });
export const sloop = makeVessel({ id: 'v2', name: 'Tern', type: 'sailboat', registration: '', notes: '', checklistStarted: '2026-03-01' });
export const oil = makeServiceItem({ id: 'i1', vesselId: 'v1', kind: 'engine-oil', label: '', intervalMonths: 12, intervalHours: 100, notes: '' });
export const paint = makeServiceItem({ id: 'i2', vesselId: 'v1', kind: 'bottom-paint', label: '', intervalMonths: 24, intervalHours: null, notes: '' });
export const reading = (id, date, hours, extra = {}) =>
  makeReading({ id, vesselId: 'v1', date, tenths: Math.round(hours * 10), meterReset: false, ...extra });
export const entry = (id, itemId, date, hours, extra = {}) =>
  makeEntry({ id, itemId, date, tenths: hours === null ? null : Math.round(hours * 10), meterReset: false, doneBy: 'diy', costMinor: null, note: '', ...extra });
export const kit = (id, expires, extra = {}) =>
  makeEquipment({ id, vesselId: 'v1', kind: 'flares', label: '', expires, notes: '', ...extra });
