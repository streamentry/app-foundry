/**
 * Fictional records used only for store screenshots. Built with the app's own domain functions, held in memory and never
 * written to SQLite. Pure: no React Native import, so the node tests can build them.
 */
import {
  DEFAULT_COUNTERS, appealClaim, dateKey, denyClaim, finishSession, fromDateKey, logSession, makeLabel, makeSettings, markPaid,
  newClaim, newSession, startSegment, writeOffClaim,
  type Claim, type Counters, type DateKey, type ServiceLabel, type Session, type Settings,
} from './domain/index.ts';

export const DEMO_ACTIVE_ID = 'demo-s-5';
/** A finished session with three timed codes and one untimed code, for the session screen. */
export const DEMO_SESSION_ID = 'demo-s-4';

export interface DemoRecords {
  readonly settings: Settings;
  readonly counters: Counters;
  readonly labels: readonly ServiceLabel[];
  /** The running session. */
  readonly active: Session;
  /** Today's sessions that are not running, newest first. */
  readonly today: readonly Session[];
  readonly claims: readonly Claim[];
  readonly recentCodes: readonly string[];
}

const MINUTE = 60_000;
const iso = (ms: number): string => new Date(ms).toISOString();

const LABELS: readonly ServiceLabel[] = [
  makeLabel({ id: 'demo-l-1', code: '97110', timed: true }),
  makeLabel({ id: 'demo-l-2', code: '97140', timed: true }),
  makeLabel({ id: 'demo-l-3', code: '97530', timed: true }),
  makeLabel({ id: 'demo-l-4', code: '97750', timed: false }),
];
const [L110, L140, L530, L750] = LABELS as readonly [ServiceLabel, ServiceLabel, ServiceLabel, ServiceLabel];

const shift = (key: DateKey, days: number): DateKey => {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
};

interface Leg { readonly label: ServiceLabel; readonly minutes: number }

/** A finished session that began `startMs`; each timed leg lasts its minutes plus 15 seconds, so whole minutes are exact. */
function finished(id: string, number: number, clientCode: string, today: DateKey, startMs: number, legs: readonly Leg[], log: boolean): Session {
  let s = newSession({ id, number, clientCode, date: today, now: iso(startMs - MINUTE) });
  let t = startMs;
  for (const [i, leg] of legs.entries()) {
    s = startSegment(s, leg.label, { now: iso(t), id: `${id}-g${i + 1}` });
    t += leg.minutes * MINUTE + 15_000;
  }
  s = finishSession(s, iso(t));
  return log ? logSession(s) : s;
}

/** 97110 11 min and 97140 9 min stopped, then 97530 running for 4 min 20 s at `nowMs`: 24 timed minutes, 2 units. */
function runningSession(today: DateKey, nowMs: number): Session {
  const running = 4 * MINUTE + 20_000;
  const first = 11 * MINUTE + 10_000;
  const second = 9 * MINUTE + 10_000;
  const begin = nowMs - running - second - first;
  let s = newSession({ id: DEMO_ACTIVE_ID, number: 5, clientCode: 'JD-04', date: today, now: iso(begin - MINUTE) });
  s = startSegment(s, L110, { now: iso(begin), id: 'demo-s-5-g1' });
  s = startSegment(s, L140, { now: iso(begin + first), id: 'demo-s-5-g2' });
  return startSegment(s, L530, { now: iso(begin + first + second), id: 'demo-s-5-g3' });
}

function claim(id: string, code: string, payer: string, amountMinor: number, serviceOn: DateKey, submittedOn: DateKey): Claim {
  return newClaim({ id, dateOfService: serviceOn, clientCode: code, payer, amountMinor, submittedOn });
}

function demoClaims(today: DateKey): Claim[] {
  const day = (n: number): DateKey => shift(today, n);
  const denied = (c: Claim, reason: string, appealBy: DateKey | null): Claim => denyClaim(c, { reason, appealBy });
  return [
    denied(claim('demo-c-1', 'MR-11', 'Payer A', 14_250, day(-16), day(-14)), 'Missing modifier', day(3)),
    denied(claim('demo-c-2', 'AK-02', 'Payer B', 9_800, day(-20), day(-18)), 'Units exceed authorization', day(6)),
    denied(claim('demo-c-3', 'TS-07', 'Payer A', 18_600, day(-30), day(-28)), 'Missing modifier', day(-2)),
    appealClaim(denied(claim('demo-c-4', 'JD-04', 'Payer C', 12_400, day(-26), day(-24)), 'Units exceed authorization', day(-4)), { appealBy: day(10) }),
    claim('demo-c-5', 'BN-09', 'Payer B', 7_650, day(-5), day(-3)),
    markPaid(claim('demo-c-6', 'LP-03', 'Payer A', 21_000, day(-22), day(-20))),
    writeOffClaim(denied(claim('demo-c-7', 'CR-12', 'Payer C', 5_400, day(-60), day(-58)), 'Missing modifier', null), 'Filing window closed'),
  ];
}

/** Everything the screenshots need. `nowMs` keeps the running timer live; `today` is the local date key. */
export function demoRecords(nowMs: number, today: DateKey): DemoRecords {
  const hour = 60 * MINUTE;
  const earlier = [
    finished('demo-s-4', 4, 'BN-09', today, nowMs - 90 * MINUTE, [
      { label: L110, minutes: 12 }, { label: L140, minutes: 14 }, { label: L530, minutes: 9 }, { label: L750, minutes: 0 },
    ], false),
    finished('demo-s-3', 3, 'TS-07', today, nowMs - 3 * hour, [{ label: L530, minutes: 16 }, { label: L140, minutes: 14 }], true),
    finished('demo-s-2', 2, 'AK-02', today, nowMs - 4.5 * hour, [{ label: L110, minutes: 38 }, { label: L750, minutes: 0 }], true),
    finished('demo-s-1', 1, 'MR-11', today, nowMs - 6 * hour, [{ label: L110, minutes: 22 }, { label: L140, minutes: 8 }], true),
  ];
  return {
    settings: makeSettings({ currency: 'USD', setupDone: true }),
    counters: { ...DEFAULT_COUNTERS, nextSession: 6 },
    labels: LABELS,
    active: runningSession(today, nowMs),
    today: earlier,
    claims: demoClaims(today),
    recentCodes: ['JD-04', 'BN-09', 'TS-07', 'AK-02', 'MR-11'],
  };
}

