import * as d from '../src/domain/index.ts';

export const TODAY = '2026-12-05';
export const settings = { currency: 'USD', setupDone: true };
export const labels = [
  { id: 'l1', code: '97110', timed: true },
  { id: 'l2', code: '97530', timed: true },
  { id: 'l3', code: '97010', timed: false },
];
export const at = (hms) => `2026-12-05T${hms}.000Z`;
let counter = 0;
export const ids = () => `seg${(counter += 1)}`;

/** Session S-0001 for JD-04: 97110 from 10:00:00 (23m40s), 97530 to 10:35:10 (11m30s), 97110 again 10:40:00 to 10:50:59 (10m59s). */
export function finishedSession(over = {}) {
  let s = d.newSession({ id: 's1', number: 1, clientCode: 'JD-04', date: TODAY, now: at('09:59:00') });
  s = d.startSegment(s, labels[0], { now: at('10:00:00'), id: ids() });
  s = d.startSegment(s, labels[1], { now: at('10:23:40'), id: ids() });
  s = d.pauseSession(s, at('10:35:10'));
  s = d.startSegment(s, labels[0], { now: at('10:40:00'), id: ids() });
  s = d.finishSession(s, at('10:50:59'));
  return { ...s, ...over };
}

export function loggedSession() {
  return d.logSession(finishedSession());
}

/** A finished session whose remainders tie: three codes with 10 minutes each. */
export function tiedSession() {
  let s = d.newSession({ id: 's2', number: 2, clientCode: 'AB-01', date: TODAY, now: at('08:00:00') });
  for (const [i, code] of ['A', 'B', 'C'].entries()) {
    const start = `${String(8 + i).padStart(2, '0')}:00:00`;
    s = d.startSegment(s, { code, timed: true }, { now: at(start), id: ids() });
  }
  s = d.finishSession(s, at('11:00:00'));
  return d.setSegmentMinutes(d.setSegmentMinutes(d.setSegmentMinutes(s, s.segments[0].id, 10), s.segments[1].id, 10), s.segments[2].id, 10);
}

export const claim = {
  id: 'c1', dateOfService: '2026-11-20', clientCode: 'JD-04', payer: 'Acme Health', amountMinor: 12550, submittedOn: '2026-11-25',
  status: 'submitted', denialReason: '', appealBy: null, writeOffReason: '',
};

export function fullData() {
  const logged = loggedSession();
  const amended = d.amendSession(logged, { id: 's3', number: 3, reason: 'Wrong code', now: at('12:00:00'), newSegmentId: (i) => `amd${i}` });
  const denied = d.denyClaim(claim, { reason: 'Missing modifier', appealBy: '2026-12-20' });
  return {
    settings, counters: { nextSession: 5 }, labels, sessions: [logged, amended], claims: [claim, { ...denied, id: 'c2' }],
  };
}
