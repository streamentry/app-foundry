/**
 * Fictional records for store screenshots. Built only with the app's own pure domain builders, so every entry is valid,
 * and never written to SQLite. Times use one fixed UTC offset so the demo reads the same on any device.
 */
import {
  addDays, applyEdit, buildEntry, DEFAULT_SETTINGS, makeCounters, makeSettings, transitionReimbursement,
  type DateKey, type Entry, type EntryInput, type ExpenseCategory, type ExpenseInput, type HandoverInput,
  type IncidentCategory, type IncidentInput, type NoteInput, type Party, type Reimbursement,
} from './domain/index.ts';
import type { Records } from './data/repository';

const DEMO_OFFSET_MIN = -300;
const GRACE_MINUTES = 5;
const OTHER_SHARE_BPS = 5000;
const CHILDREN = ['Mia', 'Leo'] as const;

type Clock = readonly [hour: number, minute: number];

/** A wall-clock time on a day, at the demo's fixed offset. */
function wall(day: DateKey, [hour, minute]: Clock): Date {
  const [y, mo, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, mo - 1, d, hour, minute) - DEMO_OFFSET_MIN * 60_000);
}

function happened(day: DateKey, scheduled: Clock, actual: Clock, place: string, children: readonly string[]): HandoverInput {
  return {
    kind: 'handover', scheduledAt: wall(day, scheduled), actualAt: wall(day, actual), result: 'happened', cancelledBy: null,
    place, children, offsetMin: DEMO_OFFSET_MIN,
  };
}

function missed(day: DateKey, scheduled: Clock, place: string, children: readonly string[]): HandoverInput {
  return {
    kind: 'handover', scheduledAt: wall(day, scheduled), actualAt: null, result: 'missed', cancelledBy: null,
    place, children, offsetMin: DEMO_OFFSET_MIN,
  };
}

function cancelled(day: DateKey, scheduled: Clock, by: Party, place: string, children: readonly string[]): HandoverInput {
  return {
    kind: 'handover', scheduledAt: wall(day, scheduled), actualAt: null, result: 'cancelled', cancelledBy: by,
    place, children, offsetMin: DEMO_OFFSET_MIN,
  };
}

function incident(day: DateKey, at: Clock, category: IncidentCategory, text: string, followUp: string, children: readonly string[]): IncidentInput {
  return { kind: 'incident', occurredAt: wall(day, at), category, text, followUp, children, offsetMin: DEMO_OFFSET_MIN };
}

function note(day: DateKey, at: Clock, text: string, children: readonly string[]): NoteInput {
  return { kind: 'note', occurredAt: wall(day, at), text, children, offsetMin: DEMO_OFFSET_MIN };
}

function expense(day: DateKey, category: ExpenseCategory, description: string, amountMinor: number, paidBy: Party, children: readonly string[]): ExpenseInput {
  return {
    kind: 'expense', occurredAt: wall(day, [12, 0]), category, description, amountMinor, paidBy,
    otherShareBps: OTHER_SHARE_BPS, children, offsetMin: DEMO_OFFSET_MIN,
  };
}

/** Builds an entry the way the app's create flow does: same validators, number from the counter, created the evening of its day. */
function build(seq: number, id: string, input: EntryInput, madeOn: DateKey): Entry {
  return buildEntry(input, { id, seq, now: wall(madeOn, [21, 0]), graceMinutes: GRACE_MINUTES });
}

/** Walks an expense through the reimbursement machine, one recorded step at a time. */
function steps(entry: Entry, to: readonly Reimbursement[], day: DateKey): Entry {
  return to.reduce((current, status) => transitionReimbursement(current, status, wall(day, [9, 0])), entry);
}

type Maker = (seq: number) => Entry;

/** Seven days ending today. Each handover day has one outcome: 4 on time, 1 late, 1 missed, 1 cancelled ahead. */
export function demoRecords(today: DateKey): Records {
  const on = (n: number): DateKey => addDays(today, n);
  const both: readonly string[] = CHILDREN;

  const plan: readonly Maker[] = [
    (seq) => build(seq, 'demo-h1', happened(on(-6), [8, 15], [8, 16], 'School gate', both), on(-6)),
    (seq) => applyEdit(
      build(seq, 'demo-h2', happened(on(-5), [17, 30], [17, 28], 'Home', both), on(-5)),
      happened(on(-5), [17, 30], [17, 28], 'Home, side gate', both),
      wall(on(-4), [9, 0]),
    ).entry,
    (seq) => build(seq, 'demo-e1', expense(on(-5), 'school', 'School trip fee', 4500, 'me', ['Mia']), on(-5)),
    (seq) => build(seq, 'demo-h3', happened(on(-4), [17, 30], [17, 47], 'School gate', both), on(-4)),
    (seq) => build(seq, 'demo-i1', incident(on(-4), [15, 10], 'schedule', 'Pickup moved to 5:30 by text at 3:10.', 'Asked for a text 30 minutes before any change.', []), on(-4)),
    (seq) => steps(build(seq, 'demo-e2', expense(on(-4), 'medical', 'Dentist check-up', 12000, 'other', ['Leo']), on(-4)), ['REQUESTED', 'SETTLED'], on(-3)),
    (seq) => build(seq, 'demo-h4', missed(on(-3), [17, 30], 'Swim club', both), on(-3)),
    (seq) => build(seq, 'demo-n1', note(on(-3), [19, 0], 'Mia asked to keep her bike at both homes.', ['Mia']), on(-3)),
    (seq) => build(seq, 'demo-i2', incident(on(-2), [16, 20], 'school', "Leo's reading folder not in his bag.", 'Teacher asked to send it home on Friday.', ['Leo']), on(-2)),
    (seq) => build(seq, 'demo-h5', happened(on(-2), [8, 15], [8, 14], 'School gate', both), on(-2)),
    (seq) => steps(build(seq, 'demo-e3', expense(on(-2), 'activities', 'Swim lessons, term 2', 9600, 'me', ['Mia']), on(-2)), ['REQUESTED'], on(-1)),
    (seq) => build(seq, 'demo-h6', cancelled(on(-1), [17, 30], 'other', 'Home', both), on(-1)),
    (seq) => steps(build(seq, 'demo-e4', expense(on(-1), 'clothing', 'Winter boots', 6450, 'me', ['Leo']), on(-1)), ['REQUESTED', 'DISPUTED'], today),
    (seq) => build(seq, 'demo-h7', happened(today, [8, 15], [8, 14], 'School gate', both), today),
  ];

  const entries = plan.map((make, i) => make(i + 1));
  const byTime = [...entries].sort((a, b) => {
    if (a.occurredAt !== b.occurredAt) return a.occurredAt < b.occurredAt ? -1 : 1;
    return a.seq - b.seq;
  });

  return {
    settings: makeSettings({
      ...DEFAULT_SETTINGS, setupDone: true, otherParentLabel: 'Sam', children: [...CHILDREN],
      graceMinutes: GRACE_MINUTES, otherShareBps: OTHER_SHARE_BPS, currency: 'USD',
    }),
    counters: makeCounters({ nextSeq: entries.length + 1 }),
    entries: byTime,
  };
}
