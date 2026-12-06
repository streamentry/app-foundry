import * as d from '../src/domain/index.ts';

export const NOW = new Date('2026-12-05T12:00:00.000Z');
export const at = (iso) => new Date(iso);
export const settings = { ...d.DEFAULT_SETTINGS, setupDone: true, children: ['Ana', 'Ben'], otherParentLabel: 'Sam', graceMinutes: 0, otherShareBps: 5000 };

let counter = 0;
export function build(input, { grace = 0, now = NOW, seq } = {}) {
  counter += 1;
  return d.buildEntry({ offsetMin: 0, ...input }, { id: `e_${counter}`, seq: seq ?? counter, now, graceMinutes: grace });
}

export const handoverInput = (over = {}) => ({
  kind: 'handover', scheduledAt: at('2026-12-05T08:00:00.000Z'), actualAt: at('2026-12-05T08:12:00.000Z'), result: 'happened',
  cancelledBy: null, place: 'School gate', children: ['Ana'], ...over,
});
export const incidentInput = (over = {}) => ({
  kind: 'incident', occurredAt: at('2026-12-04T17:00:00.000Z'), category: 'schedule', text: 'Pickup moved without notice.', followUp: '', children: [], ...over,
});
export const expenseInput = (over = {}) => ({
  kind: 'expense', occurredAt: at('2026-12-03T10:00:00.000Z'), category: 'school', description: 'Trip fee', amountMinor: 10000,
  paidBy: 'me', otherShareBps: 5000, children: [], ...over,
});
export const noteInput = (over = {}) => ({ kind: 'note', occurredAt: at('2026-12-02T09:00:00.000Z'), text: 'Called school office.', children: [], ...over });
