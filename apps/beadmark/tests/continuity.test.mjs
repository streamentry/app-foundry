import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays,
  boardCounts,
  buildLastUse,
  chipText,
  classify,
  continuityBoard,
  daysBetween,
  describeContinuity,
  filterContinuityBoard,
  planReminders,
  processContinuity,
  sortTickets,
  ticketStats,
  welderContinuity,
} from '../src/domain/index.ts';
import { dataset, qual, SETTINGS, ticket, TODAY, welder } from './fixtures.mjs';

test('date arithmetic is calendar exact across month ends and leap days', () => {
  assert.equal(addDays('2026-06-10', 180), '2026-12-07');
  assert.equal(addDays('2026-09-01', 180), '2027-02-28');
  assert.equal(addDays('2026-01-01', 180), '2026-06-30');
  assert.equal(addDays('2027-12-31', 60), '2028-02-29');
  assert.equal(daysBetween('2026-12-05', '2027-02-28'), 85);
  assert.equal(daysBetween('2026-12-05', '2026-06-30'), -158);
  assert.throws(() => addDays('2026-02-30', 1), /does not exist/);
});

test('classify: lapsed only after the lapse date, due soon inside the lead days', () => {
  assert.equal(classify(-1, 30), 'lapsed');
  assert.equal(classify(0, 30), 'dueSoon');
  assert.equal(classify(30, 30), 'dueSoon');
  assert.equal(classify(31, 30), 'ok');
  assert.equal(classify(0, 0), 'dueSoon');
});

test('qualified-on date is the last use when there are no tickets', () => {
  const pc = processContinuity(qual('q1', 'w1', 'GMAW', '2026-06-10'), new Map(), SETTINGS, TODAY);
  assert.equal(pc.lastUse, '2026-06-10');
  assert.equal(pc.lastUseFrom, 'qualification');
  assert.equal(pc.lapseDate, '2026-12-07');
  assert.equal(pc.daysLeft, 2);
  assert.equal(pc.status, 'dueSoon');
  assert.equal(chipText(pc), 'GMAW · 2 d left');
});

test('latest ticket date wins and its window runs from that date', () => {
  const tickets = [
    ticket('a', { date: '2026-03-01' }),
    ticket('b', { date: '2026-09-01' }),
    ticket('c', { date: '2026-07-01' }),
  ];
  const pc = processContinuity(
    qual('q1', 'w1', 'GMAW', '2026-01-01'),
    buildLastUse(tickets),
    SETTINGS,
    TODAY,
  );
  assert.equal(pc.lastUse, '2026-09-01');
  assert.equal(pc.lastUseFrom, 'ticket');
  assert.equal(pc.lapseDate, '2027-02-28');
  assert.equal(pc.daysLeft, 85);
  assert.equal(pc.status, 'ok');
  assert.equal(chipText(pc), 'GMAW · 85 d left');
  assert.equal(pc.remaining, 85 / 180);
});

test('a rejected weld still counts as process use', () => {
  const tickets = [ticket('a', { date: '2026-11-20', result: 'REJECT', defect: 'Crack' })];
  const pc = processContinuity(
    qual('q1', 'w1', 'GMAW', '2026-01-01'),
    buildLastUse(tickets),
    SETTINGS,
    TODAY,
  );
  assert.equal(pc.lastUse, '2026-11-20');
  assert.equal(pc.status, 'ok');
});

test('only the same welder and process count', () => {
  const tickets = [
    ticket('a', { date: '2026-11-20', process: 'SMAW' }),
    ticket('b', { date: '2026-11-21', welderId: 'w2' }),
  ];
  const pc = processContinuity(
    qual('q1', 'w1', 'GMAW', '2026-01-01'),
    buildLastUse(tickets),
    SETTINGS,
    TODAY,
  );
  assert.equal(pc.lastUseFrom, 'qualification');
  assert.equal(pc.status, 'lapsed');
});

test('lapsed chip says LAPSED and the sentence counts days ago', () => {
  const pc = processContinuity(qual('q2', 'w1', 'SMAW', '2026-01-01'), new Map(), SETTINGS, TODAY);
  assert.equal(pc.lapseDate, '2026-06-30');
  assert.equal(pc.daysLeft, -158);
  assert.equal(chipText(pc), 'SMAW · LAPSED');
  assert.match(describeContinuity(pc), /LAPSED.*lapsed 158 days ago/);
  assert.equal(pc.remaining, 0);
});

test('the lapse date itself is still inside the window; the next day is lapsed', () => {
  const q = qual('q1', 'w1', 'GMAW', '2026-06-08');
  assert.equal(processContinuity(q, new Map(), SETTINGS, '2026-12-05').daysLeft, 0);
  assert.equal(processContinuity(q, new Map(), SETTINGS, '2026-12-05').status, 'dueSoon');
  assert.equal(processContinuity(q, new Map(), SETTINGS, '2026-12-06').status, 'lapsed');
  assert.match(
    describeContinuity(processContinuity(q, new Map(), SETTINGS, '2026-12-06')),
    /lapsed 1 day ago/,
  );
});

test('window and lead come from settings', () => {
  const q = qual('q1', 'w1', 'GMAW', '2026-11-01');
  const wide = processContinuity(q, new Map(), { windowDays: 365, leadDays: 10 }, TODAY);
  assert.equal(wide.lapseDate, '2027-11-01');
  assert.equal(wide.status, 'ok');
  const narrow = processContinuity(q, new Map(), { windowDays: 30, leadDays: 10 }, TODAY);
  assert.equal(narrow.lapseDate, '2026-12-01');
  assert.equal(narrow.status, 'lapsed');
});

test('a corrected ticket stops counting; its correction does', () => {
  const tickets = [
    ticket('orig', { date: '2026-11-30', welderId: 'w1' }),
    ticket('fix', { date: '2026-11-30', welderId: 'w2', correctsId: 'orig' }),
  ];
  const lastUse = buildLastUse(tickets);
  assert.equal(lastUse.has('w1|GMAW'), false);
  assert.equal(lastUse.get('w2|GMAW'), '2026-11-30');
});

test('board sorts by soonest lapse, unqualified welders last', () => {
  const data = dataset({
    welders: [
      welder('w1', 'W-001'),
      welder('w2', 'W-002'),
      welder('w3', 'W-003'),
      welder('w4', 'W-004'),
    ],
    qualifications: [
      qual('q1', 'w1', 'GMAW', '2026-09-01'),
      qual('q2', 'w2', 'SMAW', '2026-01-01'),
      qual('q3', 'w2', 'GMAW', '2026-11-01'),
      qual('q4', 'w3', 'GTAW', '2026-06-10'),
    ],
  });
  const board = continuityBoard(data.welders, data.qualifications, data.tickets, SETTINGS, TODAY);
  assert.deepEqual(
    board.map((b) => b.welder.stamp),
    ['W-002', 'W-003', 'W-001', 'W-004'],
  );
  assert.equal(board[0].worstStatus, 'lapsed');
  assert.deepEqual(
    board[0].processes.map((p) => p.qualification.process),
    ['SMAW', 'GMAW'],
  );
  assert.equal(board[3].worstStatus, null);
  assert.deepEqual(boardCounts(board), { lapsed: 1, dueSoon: 1, ok: 2 });
});

test('welderContinuity lists processes soonest first', () => {
  const quals = [qual('a', 'w1', 'SAW', '2026-11-01'), qual('b', 'w1', 'FCAW', '2026-10-01')];
  const wc = welderContinuity(welder('w1', 'W-001'), quals, new Map(), SETTINGS, TODAY);
  assert.deepEqual(
    wc.processes.map((p) => p.qualification.process),
    ['FCAW', 'SAW'],
  );
  assert.equal(wc.worstDaysLeft, 115);
});

test('ticketStats counts accepted and rejected and ignores corrected originals', () => {
  assert.deepEqual(ticketStats([]), {
    total: 0,
    accepted: 0,
    rejected: 0,
    acceptPercent: null,
    rejectPercent: null,
  });
  const tickets = [
    ticket('a'),
    ticket('b'),
    ticket('c', { result: 'REJECT', defect: 'Crack' }),
    ticket('d', { result: 'REJECT', defect: 'Crack' }),
    ticket('e', { correctsId: 'd' }),
  ];
  const s = ticketStats(tickets);
  assert.equal(s.total, 4);
  assert.equal(s.accepted, 4 - 1);
  assert.equal(s.rejected, 1);
  assert.equal(s.acceptPercent, 75);
  assert.equal(s.rejectPercent, 25);
  assert.equal(
    ticketStats([ticket('a'), ticket('b'), ticket('c', { result: 'REJECT', defect: 'Crack' })])
      .acceptPercent,
    67,
  );
});

test('sortTickets is newest first and stable on ties', () => {
  const s = sortTickets([
    ticket('a', { date: '2026-01-01' }),
    ticket('b', { date: '2026-03-01', loggedAt: '2026-03-01T08:00:00.000Z' }),
    ticket('c', { date: '2026-03-01', loggedAt: '2026-03-01T23:00:00.000Z' }),
  ]);
  assert.deepEqual(
    s.map((t) => t.id),
    ['c', 'b', 'a'],
  );
});

test('reminders: a lead reminder and a last-day reminder per process, none for lapsed', () => {
  const data = dataset({
    qualifications: [
      qual('q1', 'w1', 'GMAW', '2026-11-01'),
      qual('q2', 'w1', 'SMAW', '2026-01-01'),
    ],
  });
  const board = continuityBoard(data.welders, data.qualifications, [], SETTINGS, TODAY);
  const plan = planReminders(board, SETTINGS, TODAY);
  assert.deepEqual(
    plan.map((r) => [r.key, r.on]),
    [
      ['q1-lead', '2027-03-31'],
      ['q1-last', '2027-04-30'],
    ],
  );
  assert.match(plan[0].title, /GMAW continuity ends in 30 days/);
  assert.match(plan[0].body, /Ana Ruiz \(W-001\)/);
});

test('reminders skip a lead date already in the past but keep the last day', () => {
  const data = dataset({ qualifications: [qual('q1', 'w1', 'GMAW', '2026-06-10')] });
  const board = continuityBoard(data.welders, data.qualifications, [], SETTINGS, TODAY);
  const plan = planReminders(board, SETTINGS, TODAY);
  assert.deepEqual(
    plan.map((r) => [r.key, r.on]),
    [['q1-last', '2026-12-07']],
  );
  const noLead = { windowDays: 180, leadDays: 0 };
  assert.equal(
    planReminders(
      continuityBoard(data.welders, data.qualifications, [], noLead, TODAY),
      noLead,
      TODAY,
    ).length,
    1,
  );
});

test('board filters keep matching processes and drop welders with none', () => {
  const data = dataset({
    welders: [
      welder('w1', 'W-001'),
      welder('w2', 'W-002'),
      welder('w3', 'W-003'),
      welder('w4', 'W-004'),
    ],
    qualifications: [
      qual('q1', 'w1', 'GMAW', '2026-09-01'),
      qual('q2', 'w2', 'SMAW', '2026-01-01'),
      qual('q3', 'w2', 'GMAW', '2026-11-01'),
      qual('q4', 'w3', 'GTAW', '2026-06-10'),
    ],
  });
  const board = continuityBoard(data.welders, data.qualifications, data.tickets, SETTINGS, TODAY);
  assert.deepEqual(
    filterContinuityBoard(board, 'all').map((w) => w.welder.stamp),
    ['W-002', 'W-003', 'W-001', 'W-004'],
  );
  const lapsed = filterContinuityBoard(board, 'lapsed');
  assert.deepEqual(
    lapsed.map((w) => w.welder.stamp),
    ['W-002'],
  );
  assert.deepEqual(
    lapsed[0].processes.map((p) => p.qualification.process),
    ['SMAW'],
  );
  assert.equal(lapsed[0].worstStatus, 'lapsed');
  const dueSoon = filterContinuityBoard(board, 'dueSoon');
  assert.deepEqual(
    dueSoon.map((w) => w.welder.stamp),
    ['W-003'],
  );
  const ok = filterContinuityBoard(board, 'ok');
  assert.deepEqual(
    ok.map((w) => [w.welder.stamp, w.processes.map((p) => p.qualification.process)]),
    [
      ['W-002', ['GMAW']],
      ['W-001', ['GMAW']],
    ],
  );
  assert.deepEqual(filterContinuityBoard([], 'lapsed'), []);
});
