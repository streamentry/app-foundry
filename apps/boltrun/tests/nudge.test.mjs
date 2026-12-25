import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, atHour, daysBetween } from '../src/core/days.ts';
import { LINES } from '../src/core/lines.ts';
import { FRESH, readMemory, settle, usualHour, visit, waitFor } from '../src/core/memory.ts';
import { KINDS, planSeries, RULES } from '../src/core/nudge.ts';
import { DEFAULT_SETTINGS } from '../src/core/settings.ts';
import { seeded } from './bench.mjs';
import { job, piece, TODAY } from './shop.mjs';

const quoted = (id, ago, over = {}) =>
  job({
    id,
    name: `Job ${id}`,
    stage: 'quoted',
    stageOn: addDays(TODAY, -ago),
    touchedOn: addDays(TODAY, -ago),
    ...over,
  });
const ordered = (id, ago) => quoted(id, ago, { stage: 'ordered', ordered: 18288 * 6 });
const draft = (id, ago) =>
  job({
    id,
    name: `Job ${id}`,
    touchedOn: addDays(TODAY, -ago),
    pieces: [piece(20, 20, { typical: true }), piece(9, 9)],
  });
const plan = (jobs, over = {}) =>
  planSeries({
    jobs,
    now: atHour(TODAY, 12),
    today: TODAY,
    lastVisit: TODAY,
    usualHour: null,
    settings: DEFAULT_SETTINGS,
    history: [],
    ignored: 0,
    allowed: true,
    ...over,
  });

test('silent without a yes, without a reason, and for a kind that is switched off', () => {
  assert.deepEqual(plan([quoted('a', 9)], { allowed: false }), []);
  assert.deepEqual(plan([]), []);
  assert.deepEqual(plan([quoted('a', 9, { stage: 'cut', ordered: 1, finished: true })]), []);
  const off = { ...DEFAULT_SETTINGS, nudges: { order: false, cut: true, measure: true } };
  assert.deepEqual(plan([quoted('a', 9)], { settings: off }), []);
});

test('each kind waits for its own time', () => {
  for (const [make, kind, wait] of [
    [quoted, 'order', RULES.quotedFor],
    [ordered, 'cut', RULES.orderedFor],
    [draft, 'measure', RULES.unmeasuredFor],
  ]) {
    const [first] = plan([make('a', 0)]);
    assert.equal(first?.kind, kind);
    assert.ok(daysBetween(TODAY, first.day) >= wait, kind);
    const [ripe] = plan([make('a', 30)]);
    assert.equal(ripe.day, addDays(TODAY, RULES.afterVisit), 'and never right after a visit');
  }
});

test('a series gets slower, ends three weeks after the last visit, and never says one thing twice', () => {
  const series = plan([
    quoted('a', 30),
    ordered('b', 30),
    draft('c', 30),
    quoted('d', 30),
    quoted('e', 30),
  ]);
  assert.ok(series.length >= 2 && series.length <= RULES.most);
  const gaps = series.slice(1).map((n, i) => daysBetween(series[i].day, n.day));
  gaps.forEach((g, i) => assert.ok(g >= RULES.gap && (i === 0 || g > gaps[i - 1]), String(gaps)));
  assert.ok(series.every((n) => daysBetween(TODAY, n.day) <= RULES.silence));
  assert.equal(new Set(series.map((n) => n.subject)).size, series.length);
});

test('after three weeks without a visit there is nothing, whatever the jobs say', () => {
  for (const jobs of [[quoted('a', 0)], [ordered('b', 0)], [draft('c', 0), quoted('d', 25)]])
    assert.deepEqual(plan(jobs, { lastVisit: addDays(TODAY, -RULES.silence) }), []);
});

test('ignored nudges: longer gaps, then none', () => {
  const shown = [
    {
      kind: 'cut',
      subject: 'z',
      line: 0,
      day: addDays(TODAY, -1),
      at: atHour(addDays(TODAY, -1), 18),
    },
  ];
  const first = (ignored) => plan([quoted('a', 30)], { history: shown, ignored })[0]?.day;
  assert.equal(first(0), addDays(TODAY, RULES.gap - 1));
  assert.ok(first(1) > first(0) && first(2) > first(1));
  assert.equal(first(RULES.enough), undefined);
});

test('quiet hours hold for every habit and setting', () => {
  for (let h = 0; h < 24; h += 1)
    for (const n of plan([quoted('a', 30), ordered('b', 30)], { usualHour: h })) {
      const hour = new Date(n.at).getHours();
      assert.ok(hour >= 8 && hour <= 20, String(hour));
    }
  const at = plan([quoted('a', 30)], {
    settings: { ...DEFAULT_SETTINGS, hour: 9 },
    usualHour: 17,
  })[0].at;
  assert.equal(new Date(at).getHours(), 9);
});

test('lines rotate through the pool, and a job is not nagged about the same thing', () => {
  let history = [];
  const lines = [];
  let day = TODAY;
  for (let i = 0; i < 12; i += 1) {
    const [n] = plan([quoted(`n${i}`, 60)], {
      history,
      today: day,
      lastVisit: day,
      now: atHour(day, 12),
    });
    lines.push(n.line);
    history = [...history, n];
    day = n.day;
  }
  assert.deepEqual(new Set(lines).size, LINES.order.length);
  lines.slice(1).forEach((l, i) => assert.notEqual(l, lines[i]));
  const before = [{ kind: 'order', subject: 'a', line: 2, day: addDays(TODAY, -10), at: 0 }];
  assert.deepEqual(plan([quoted('a', 40)], { history: before }), []);
});

test('400 random shops: caps and truth hold for every nudge', () => {
  const r = seeded(77);
  for (let i = 0; i < 400; i += 1) {
    const jobs = Array.from({ length: r.whole(0, 8) }, (_, k) =>
      r.pick([quoted, ordered, draft])(`${k}`, r.whole(0, 60)),
    );
    const lastVisit = addDays(TODAY, -r.whole(0, 30));
    const series = plan(jobs, { lastVisit, ignored: r.whole(0, 6), usualHour: r.whole(0, 23) });
    assert.ok(series.length <= RULES.most);
    series.forEach((n, k) => {
      assert.ok(n.at > atHour(TODAY, 12));
      assert.ok(daysBetween(lastVisit, n.day) <= RULES.silence);
      if (k > 0) assert.ok(daysBetween(series[k - 1].day, n.day) >= RULES.gap);
      const about = jobs.find((j) => j.id === n.subject);
      assert.equal(about.stage, { order: 'quoted', cut: 'ordered', measure: 'draft' }[n.kind]);
      assert.doesNotMatch(n.title + n.body, /[{}]|undefined|NaN/);
    });
  }
});

test('every pool has six lines or more, written by hand: no cheer, no guilt, no repeats', () => {
  const all = [];
  for (const kind of KINDS) {
    assert.ok(LINES[kind].length >= 6, kind);
    for (const { title, body } of LINES[kind]) {
      all.push(title, body);
      assert.ok(title.length <= 60 && body.length <= 150, title);
      assert.doesNotMatch(
        title + body,
        /!|miss you|come back|don't forget|hurry|last chance|streak|\p{Extended_Pictographic}/iu,
      );
      assert.match(title + body, /\{job\}/, 'names the job');
    }
  }
  assert.equal(new Set(all).size, all.length);
});

test('memory: what fired is shown, a prompt visit answers it, a late one does not', () => {
  const series = plan([quoted('a', 30), ordered('b', 30), draft('c', 30)]);
  const waiting = waitFor(FRESH, series);
  assert.equal(waitFor(waiting, series), waiting, 'nothing new, nothing written');
  const fired = settle(waiting, series[0].at + 1);
  assert.deepEqual([fired.history.length, fired.waiting.length], [1, series.length - 1]);
  assert.equal(visit(waiting, series[0].at + 3_600_000).ignored, 0);
  const late = visit(waiting, series.at(-1).at + 9 * 86_400_000);
  assert.deepEqual([late.ignored, late.waiting.length], [series.length, 0]);
  assert.equal(
    visit({ ...late, ignored: 3 }, late.history.at(-1).at + 10 * 86_400_000).ignored,
    3,
    'judged once',
  );
});

test('memory survives a restart, and nonsense does no harm', () => {
  const m = visit(waitFor(FRESH, plan([quoted('a', 30)])), atHour(TODAY, 9));
  assert.deepEqual(readMemory(JSON.stringify(m)), m);
  for (const t of [
    null,
    '',
    '{',
    '[]',
    '7',
    '{"history":[{}],"hours":[99],"ignored":-3,"answer":"maybe"}',
  ])
    assert.deepEqual(readMemory(t), FRESH);
  assert.equal(usualHour([9, 20]), null);
  assert.equal(usualHour([9, 20, 10]), 10);
});
