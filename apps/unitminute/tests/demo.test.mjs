import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_ACTIVE_ID, DEMO_SESSION_ID, demoRecords } from '../src/demoData.ts';
import * as d from '../src/domain/index.ts';

const NOW = Date.parse('2026-12-18T15:30:00.000Z');
const TODAY = '2026-12-18';

test('the running demo session has 24 timed minutes and 2 units, 14 minutes from unit 3', () => {
  const { active } = demoRecords(NOW, TODAY);
  assert.equal(active.id, DEMO_ACTIVE_ID);
  assert.equal(active.status, 'running');
  assert.equal(active.clientCode, 'JD-04');
  const u = d.sessionUnits(active, NOW);
  assert.equal(u.timedMinutes, 24);
  assert.equal(u.totalUnits, 2);
  assert.equal(d.minutesToNextUnit(u.timedMinutes), 14);
});

test('three earlier sessions are logged and the finished demo session resolves its units', () => {
  const { today } = demoRecords(NOW, TODAY);
  assert.deepEqual(today.map((s) => s.status), ['finished', 'logged', 'logged', 'logged']);
  assert.equal(today[0].id, DEMO_SESSION_ID);
  for (const s of today) {
    assert.equal(s.date, TODAY);
    assert.equal(d.sessionUnits(s, NOW).resolved, true);
  }
  const shown = d.sessionUnits(today[0], NOW);
  assert.equal(shown.lines.length, 3);
  assert.equal(shown.untimed.length, 1);
  const sum = d.daySummary(today, NOW);
  assert.equal(sum.sessions, 4);
  assert.equal(sum.awaitingTie, 0);
});

test('demo claims cover the statuses with deadlines 3 and 6 days ahead and one passed', () => {
  const { claims } = demoRecords(NOW, TODAY);
  assert.deepEqual(claims.map((c) => c.status).sort(), ['appealed', 'denied', 'denied', 'denied', 'paid', 'submitted', 'writtenOff']);
  for (const c of claims) {
    assert.ok(d.CLAIM_STATUSES.includes(c.status));
    assert.deepEqual(d.makeClaim(c), c);
    assert.ok(Number.isSafeInteger(c.amountMinor) && c.amountMinor > 0);
  }
  assert.deepEqual(d.appealDeadlines(claims, TODAY), { past: 1, dueSoon: 2 });
  assert.deepEqual(claims.filter((c) => c.status === 'denied').map((c) => d.daysLeft(c.appealBy, TODAY)).sort((a, b) => a - b), [-2, 3, 6]);
  assert.ok(claims.find((c) => c.status === 'writtenOff').writeOffReason.length > 0);
  assert.ok(Number.isSafeInteger(d.outstandingMinor(claims)));
});

test('demo settings, labels and client codes obey the app limits', () => {
  const r = demoRecords(NOW, TODAY);
  assert.deepEqual(r.settings, { currency: 'USD', setupDone: true });
  assert.deepEqual(r.labels.map((l) => [l.code, l.timed]), [['97110', true], ['97140', true], ['97530', true], ['97750', false]]);
  const codes = [r.active, ...r.today].map((s) => s.clientCode).concat(r.claims.map((c) => c.clientCode), r.recentCodes);
  for (const c of codes) assert.ok(c.length > 0 && c.length <= d.MAX_CLIENT_CODE);
  for (const s of [r.active, ...r.today]) assert.deepEqual(d.makeSession(s), s);
});
