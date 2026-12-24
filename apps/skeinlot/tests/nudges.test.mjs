import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, atHour } from '../src/domain/days.ts';
import { LINES } from '../src/domain/nudgeLines.ts';
import {
  NO_MEMORY,
  readMemory,
  remember,
  settle,
  usualHour,
  visit,
} from '../src/domain/nudgeMemory.ts';
import { NUDGE_KINDS, planNudge, RULES, skeinWords } from '../src/domain/nudges.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { hold, release, saveLot, saveNeed, saveProject, saveYarn } from '../src/domain/stash.ts';
import { EMPTY_STASH } from '../src/domain/types.ts';
import { lot, must, need, project, stash1, TODAY, yarn } from './kit.mjs';

const ago = (n) => addDays(TODAY, -n);
const ahead = (n) => addDays(TODAY, n);
const only = (kind) => ({
  ...DEFAULT_SETTINGS,
  nudges: { short: kind === 'short', held: kind === 'held', oddment: kind === 'oddment' },
});
const ask = (stash, over = {}) =>
  planNudge({
    stash,
    today: TODAY,
    now: atHour(TODAY, 15),
    lastVisit: TODAY,
    usualHour: 18,
    settings: DEFAULT_SETTINGS,
    history: [],
    allowed: true,
    ...over,
  });
const shown = (kind, subject, daysAgo, over = {}) => ({
  kind,
  subject,
  line: 0,
  day: ago(daysAgo),
  at: atHour(ago(daysAgo), 18),
  fate: 'answered',
  ...over,
});

/** Short of 2 skeins of lot 5120, untouched for `days`. No oddments. */
const shortStash = (days = 10) => {
  let s = must(saveNeed(stash1(), need('n1', 'cardi', 'merino', 85)));
  s = saveProject(s, { ...s.projects[0], name: 'Blue cardigan', touchedOn: ago(days) });
  return s;
};
const heldStash = (days = 40) => {
  const s = must(hold(stash1(), 'n1', 'C', 60, 'h'));
  return saveProject(s, { ...s.projects[0], name: 'Blue cardigan', touchedOn: ago(days) });
};
const oddStash = () =>
  must(
    saveLot(
      saveYarn(EMPTY_STASH, yarn('fell', { name: 'Fell Merino' })),
      lot('o', 'fell', '77', 4),
    ),
  );

test('nothing true, nothing said', () => {
  assert.equal(ask(EMPTY_STASH), null);
  assert.equal(ask(stash1()), null, 'a plan that fits is no news');
  assert.equal(
    ask(saveProject(shortStash(), { ...shortStash().projects[0], status: 'dropped' })),
    null,
  );
});

test('short of yarn: said once the project has been left for a week', () => {
  const n = ask(shortStash(10));
  assert.deepEqual([n.kind, n.subject, n.day], ['short', 'n1', ahead(RULES.afterVisit)]);
  assert.match(`${n.title} ${n.body}`, /Blue cardigan/);
  assert.match(n.body, /2 skeins of lot 5120/);
  assert.equal(ask(shortStash(0)).day, ahead(7), 'counted from the day it was last touched');
});

test('held for a long time: thirty days without a touch', () => {
  const n = ask(heldStash(40));
  assert.deepEqual([n.kind, n.subject], ['held', 'cardi']);
  assert.match(n.body, /6 skeins of Yarn merino/);
  assert.equal(ask(heldStash(20)).day, ahead(10));
  assert.equal(ask(heldStash(0)), null, 'that would be after the silence starts');
});

test('an oddment is less than one skein, and nobody holds it', () => {
  const n = ask(oddStash());
  assert.deepEqual([n.kind, n.subject, n.title], ['oddment', 'o', '0.4 of a skein of Fell Merino']);
  assert.equal(ask(must(saveLot(oddStash(), lot('o', 'fell', '77', 10)))), null);
  assert.equal(ask(must(saveLot(oddStash(), lot('o', 'fell', '77', 0)))), null);
  let s = saveProject(oddStash(), project('p'));
  s = must(saveNeed(s, need('n', 'p', 'fell', 4)));
  s = must(hold(s, 'n', 'o', 4, 'h'));
  assert.equal(ask(s), null);
});

test('it is gone as soon as it stops being true', () => {
  const s = heldStash();
  assert.notEqual(ask(s), null);
  assert.equal(ask(release(s, 'h'))?.kind, undefined);
  const bought = must(saveLot(shortStash(), lot('C', 'merino', '5120', 90, 3)));
  assert.equal(ask(bought), null);
  assert.equal(ask(saveProject(s, { ...s.projects[0], touchedOn: TODAY })), null, 'touched again');
});

test('without a yes, or with its switch off, nothing', () => {
  assert.equal(ask(shortStash(), { allowed: false }), null);
  assert.equal(ask(shortStash(), { settings: only('held') }), null);
  assert.equal(ask(heldStash(), { settings: only('short') }), null);
  assert.equal(ask(oddStash(), { settings: only('short') }), null);
});

test('three days apart, two days after a visit, and at most one', () => {
  const s = shortStash();
  assert.equal(ask(s, { history: [shown('oddment', 'x', 0)] }).day, ahead(3));
  assert.equal(ask(s, { history: [shown('oddment', 'x', 10)] }).day, ahead(2));
  assert.equal(ask(s, { lastVisit: ago(5) }).day, TODAY);
  assert.equal(Array.isArray(ask(s)), false);
});

test('a time that has passed today moves to tomorrow', () => {
  const n = ask(shortStash(), { lastVisit: ago(5), now: atHour(TODAY, 18) });
  assert.equal(n.day, ahead(1));
  assert.ok(n.at > atHour(TODAY, 18));
});

test('quiet hours: nothing starts before 8:00 or from 21:00 on', () => {
  const hourOf = (over) => new Date(ask(shortStash(), over).at).getHours();
  for (let h = 0; h < 24; h += 1) {
    const got = hourOf({ usualHour: h });
    assert.ok(got >= 8 && got < 21, `${h} became ${got}`);
    if (h >= 8 && h < 21) assert.equal(got, h);
  }
  assert.equal(hourOf({ usualHour: null }), 19);
  assert.equal(
    hourOf({ settings: { ...DEFAULT_SETTINGS, nudgeHour: 9 } }),
    9,
    'the chosen hour wins',
  );
});

test('after two ignored in a row it waits a fortnight', () => {
  const twice = (a, b) => [
    shown('oddment', 'x', 6, { fate: a }),
    shown('held', 'y', 1, { fate: b }),
  ];
  assert.equal(ask(shortStash(), { history: twice('ignored', 'ignored') }).day, ahead(13));
  assert.equal(ask(shortStash(), { history: twice('ignored', 'answered') }).day, ahead(2));
  assert.equal(ask(shortStash(), { history: twice('answered', 'ignored') }).day, ahead(2));
});

test('four weeks without a visit: silence', () => {
  assert.equal(ask(shortStash(60), { lastVisit: ago(28) }), null);
  assert.equal(ask(shortStash(60), { lastVisit: ago(400) }), null);
  assert.equal(ask(shortStash(60), { lastVisit: ago(27) }).day, TODAY, 'the last day it may speak');
});

test('the same subject rests for sixty days, and kinds take turns', () => {
  assert.equal(ask(oddStash(), { history: [shown('oddment', 'o', 20)] }), null);
  assert.equal(ask(oddStash(), { history: [shown('oddment', 'o', 60)] }).kind, 'oddment');
  assert.equal(ask(oddStash(), { history: [shown('oddment', 'o', 40)] }).day, ahead(20));
  let both = must(saveLot(shortStash(), lot('U', 'merino', '', 3, 4)));
  assert.equal(ask(both).kind, 'short');
  assert.equal(ask(both, { history: [shown('short', 'other', 9)] }).kind, 'oddment');
});

test('a line is never used twice in a row, and the pool goes round', () => {
  let history = [];
  const seen = [];
  for (let i = 0; i < 12; i += 1) {
    const n = ask(oddStash(), { history: history.map((h) => ({ ...h, subject: `s${i}${h.at}` })) });
    seen.push(n.line);
    history = [...history, { ...shown('oddment', 'o', 100 - i), line: n.line }];
  }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
});

test('six or more lines a kind, all different, every one filled in and in the voice', () => {
  const all = [];
  const stashes = { short: shortStash(), held: heldStash(), oddment: oddStash() };
  for (const kind of NUDGE_KINDS) {
    assert.ok(LINES[kind].length >= 6);
    LINES[kind].forEach((raw, i) => {
      const n = ask(stashes[kind], {
        history: [shown(kind, 'other', 10, { line: i - 1 < 0 ? LINES[kind].length - 1 : i - 1 })],
      });
      assert.equal(n.line, i);
      const text = `${n.title} / ${n.body}`;
      all.push(n.title);
      assert.doesNotMatch(text, /[{}]|undefined| {2}|\.\.|: \./, text);
      assert.doesNotMatch(
        text,
        /!|miss you|come back|don't forget|hurry up|last chance|streak|\p{Extended_Pictographic}/iu,
        text,
      );
      assert.match(`${raw.title}${raw.body}`, /\{(yarn|project)\}/, 'names something in the stash');
      assert.ok(n.title.length <= 60 && n.body.length <= 150, text);
    });
  }
  assert.equal(new Set(all).size, all.length);
});

test('long names are cut and amounts are said in words', () => {
  let s = shortStash();
  s = saveProject(s, { ...s.projects[0], name: 'W'.repeat(120) });
  assert.ok(ask(s).title.length < 60);
  assert.deepEqual([4, 10, 15, 60].map(skeinWords), [
    '0.4 of a skein',
    '1 skein',
    '1.5 skeins',
    '6 skeins',
  ]);
});

test('memory: shown, answered, ignored', () => {
  const n = ask(shortStash());
  let m = visit(NO_MEMORY, atHour(TODAY, 15));
  assert.deepEqual([m.lastVisit, m.hours], [TODAY, [15]]);
  m = remember(m, n);
  assert.equal(settle(m, n.at - 1), m, 'not shown yet');
  const soon = visit(m, n.at + 3_600_000);
  assert.deepEqual([soon.waiting, soon.history[0].fate], [null, 'answered']);
  assert.equal(visit(m, n.at + 5 * 86_400_000).history[0].fate, 'ignored');
  assert.equal(visit(soon, n.at + 9 * 86_400_000).history[0].fate, 'answered', 'judged once');
  assert.equal(remember(m, null).waiting, null);
  assert.deepEqual(readMemory(JSON.stringify(soon)), soon);
  assert.deepEqual(readMemory(JSON.stringify(m)), m);
  for (const bad of [null, '', '{', '[]', '{"history":[3],"hours":["x",40],"answer":"maybe"}'])
    assert.deepEqual(readMemory(bad), NO_MEMORY);
});

test('the usual hour is the middle of the recent ones, once there are three', () => {
  assert.equal(usualHour([20, 21]), null);
  assert.equal(usualHour([8, 20, 21]), 20);
  assert.equal(usualHour([20, 20, 7, 21, 20]), 20);
});
