import { makeSite, makeArea, makeTask, MASK_MON_FRI } from '../src/domain/index.ts';

export const at = (y, m, d, h = 0, mi = 0, s = 0) => new Date(y, m - 1, d, h, mi, s).getTime();

export function sampleSite(patch = {}) {
  return makeSite({
    id: 'site1', name: 'Harbor Dental', address: '12 Pier Rd', contactName: 'Pat Manager', contactPhone: '+1 (555) 010-0199',
    contactEmail: 'pat@example.com', weekdays: MASK_MON_FRI, windowStart: 22 * 60, windowEnd: 5 * 60, startDate: '2026-11-30',
    ...patch,
  });
}

export function sampleChecklist() {
  const areas = [
    makeArea({ id: 'a2', siteId: 'site1', name: 'Restrooms', position: 1 }),
    makeArea({ id: 'a1', siteId: 'site1', name: 'Entry', position: 0 }),
  ];
  const tasks = [
    makeTask({ id: 't3', siteId: 'site1', areaId: 'a2', name: 'Restock soap', position: 1 }),
    makeTask({ id: 't1', siteId: 'site1', areaId: 'a1', name: 'Vacuum mat', position: 0 }),
    makeTask({ id: 't2', siteId: 'site1', areaId: 'a2', name: 'Clean sinks', position: 0 }),
  ];
  return { areas, tasks };
}
