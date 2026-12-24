/** The findings of the first independent review, one test or more each. The numbers are the reviewer's. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBackup, writeBackup } from '../src/domain/backup.ts';
import { checkStash } from '../src/domain/check.ts';
import { shoppingCsv, stashCsv } from '../src/domain/csv.ts';
import { addDays, atHour } from '../src/domain/days.ts';
import { planNudge } from '../src/domain/nudges.ts';
import * as sample from '../src/domain/sample.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import * as shelves from '../src/domain/shelf.ts';
import * as core from '../src/domain/stash.ts';
import { EMPTY_STASH } from '../src/domain/types.ts';
import * as words from '../src/strings.ts';
import { lot, must, need, project, stash1, TODAY, yarn } from './kit.mjs';

const { hold, holdPlan, knitUp, plan, saveLot, saveNeed, saveProject, saveYarn, shoppingList } =
  core;
const N = (s, id = 'n1') => s.needs.find((n) => n.id === id);
const L = (s, id) => s.lots.find((l) => l.id === id);
const ids = (i) => `new${i}`;
const say = (s, id = 'n1') =>
  words.lotCheck(plan(s, N(s, id)), N(s, id), (l) => L(s, l)?.dyeLot ?? '');

/** One yarn in the given lots, and a project that needs some of it in one lot. */
function shelf(lots, amount, over) {
  let s = saveYarn(EMPTY_STASH, yarn('y'));
  lots.forEach(([id, label, onHand], i) => {
    s = must(saveLot(s, lot(id, 'y', label, onHand, i)));
  });
  s = saveProject(s, project('p'));
  return must(saveNeed(s, need('n1', 'p', 'y', amount, over)));
}

test('1: a lot that covers the whole need is offered although a smaller one is held', () => {
  let s = must(hold(shelf([['A', '11', 50]], 80), 'n1', 'A', 50, 'h'));
  s = must(saveLot(s, lot('B', 'y', '22', 90, 5)));
  const p = plan(s, N(s));
  assert.deepEqual([p.kind, p.lot.lotId, p.open], ['switch', 'B', 80]);
  assert.match(say(s).line, /22/);
  assert.equal(say(s).tone, 'yes');
  assert.deepEqual(shoppingList(s), [], 'nothing has to be bought');
  assert.equal(shelves.projectRows(s)[0].verdict, 'ready');
  const after = must(holdPlan(s, N(s), p, ids));
  assert.deepEqual(
    after.holds.map((h) => [h.lotId, h.amount]),
    [['B', 80]],
  );
  assert.equal(plan(after, N(after)).kind, 'covered');
});

test('1: no switch when it would not cover everything, or once yarn is used', () => {
  let s = must(hold(shelf([['A', '11', 50]], 80), 'n1', 'A', 50, 'h'));
  assert.equal(plan(must(saveLot(s, lot('B', 'y', '22', 79, 5))), N(s)).kind, 'short');
  s = must(knitUp(s, 'h', 10));
  s = must(saveLot(s, lot('B', 'y', '22', 90, 5)));
  assert.equal(plan(s, N(s)).kind, 'short', 'the finished part is in lot 11');
  // The held lot is still the first choice when it can cover the rest itself.
  let t = must(hold(shelf([['A', '11', 90]], 80), 'n1', 'A', 50, 'h'));
  t = must(saveLot(t, lot('B', 'y', '22', 80, 5)));
  assert.deepEqual([plan(t, N(t)).kind, plan(t, N(t)).lot.lotId], ['one-lot', 'A']);
});

test('2: finishing with held yarn either uses it or puts it back', () => {
  let s = shelf(
    [
      ['A', '11', 50],
      ['B', '22', 40],
    ],
    80,
    { oneLot: false },
  );
  s = must(hold(s, 'n1', 'A', 50, 'a'));
  s = must(hold(s, 'n1', 'B', 30, 'b'));
  const used = must(core.finishProject(s, 'p', 'used'));
  assert.deepEqual([used.projects[0].status, used.holds.length, N(used).used], ['done', 0, 80]);
  assert.deepEqual([L(used, 'A').onHand, L(used, 'B').onHand], [0, 10]);
  assert.equal(checkStash(used).ok, true);
  const back = must(core.finishProject(s, 'p', 'back'));
  assert.deepEqual([back.projects[0].status, back.holds.length, N(back).used], ['done', 0, 0]);
  assert.deepEqual([L(back, 'A').onHand, L(back, 'B').onHand], [50, 40]);
  assert.equal(core.finishProject(s, 'ghost', 'used').fault, 'missing');
});

test('4: asking for less trims what is held, smallest hold first', () => {
  let s = shelf(
    [
      ['A', '11', 50],
      ['B', '22', 40],
    ],
    80,
    { oneLot: false },
  );
  s = must(hold(s, 'n1', 'A', 50, 'a'));
  s = must(hold(s, 'n1', 'B', 30, 'b'));
  const at = (amount) =>
    must(saveNeed(s, { ...N(s), amount })).holds.map((h) => [h.lotId, h.amount]);
  assert.deepEqual(at(80), [
    ['A', 50],
    ['B', 30],
  ]);
  assert.deepEqual(at(70), [
    ['A', 50],
    ['B', 20],
  ]);
  assert.deepEqual(at(50), [['A', 50]]);
  assert.deepEqual(at(20), [['A', 20]]);
  s = must(knitUp(s, 'a', 40));
  assert.deepEqual(at(50), [['B', 10]], 'counted after what is used');
  assert.deepEqual(at(30), []);
});

test('6: one yarn is needed once in a project', () => {
  const s = shelf([['A', '11', 50]], 40);
  assert.equal(saveNeed(s, need('n2', 'p', 'y', 40)).fault, 'twice');
  assert.equal(saveNeed(s, { ...N(s), amount: 50 }).ok, true, 'changing it is fine');
  const other = saveProject(s, project('q'));
  assert.equal(saveNeed(other, need('n2', 'q', 'y', 40)).ok, true);
  const twice = { ...s, needs: [...s.needs, need('n2', 'p', 'y', 40)] };
  assert.deepEqual(checkStash(twice), { ok: false, why: 'duplicate' });
  assert.equal(readBackup(writeBackup(twice, DEFAULT_SETTINGS, new Date())).why, 'duplicate');
});

test('7: a labeled lot goes before an unlabeled one', () => {
  const both = shelf(
    [
      ['U', '', 60],
      ['A', '11', 90],
    ],
    60,
  );
  assert.equal(plan(both, N(both)).lot.lotId, 'A');
  const only = shelf(
    [
      ['U', '', 60],
      ['A', '11', 30],
    ],
    60,
  );
  assert.equal(plan(only, N(only)).lot.lotId, 'U');
});

test('7: yarn without a label is mentioned when it is not enough', () => {
  const s = shelf([['U', '', 100]], 120);
  const { line, also } = say(s);
  assert.notEqual(line, 'Short 12 skeins');
  assert.match([line, ...also].join(' '), /10 skeins/);
  assert.match(also.join(' '), /Buy 12 from one lot/);
  const more = shelf(
    [
      ['A', '11', 30],
      ['U', '', 80],
    ],
    120,
  );
  assert.match(say(more).also.join(' '), /8 skeins/);
});

test('8: a second tap does nothing until the gate opens again', async () => {
  const { gate } = await import('../src/domain/gate.ts');
  const g = gate();
  let runs = 0;
  const go = (works) => g.pass(() => ((runs += 1), works));
  assert.equal(go(false), false);
  assert.equal(go(true), true, 'a refusal leaves it open');
  assert.equal(go(true), false);
  assert.equal(runs, 2);
  g.open();
  assert.equal(go(true), true);
});

test('9: clearing the sample leaves everything that was typed in', () => {
  const made = sample.sampleStash(TODAY);
  assert.equal(sample.hasSample(made), true);
  assert.deepEqual(sample.ownPart(made, ids), EMPTY_STASH);
  assert.equal(sample.hasSample(stash1()), false);

  const fell = made.yarns[0];
  let s = saveYarn(made, yarn('mine'));
  s = must(saveLot(s, lot('mylot', 'mine', '1', 50)));
  s = must(saveLot(s, lot('extra', fell.id, '9999', 30))); // a real lot of a made-up yarn
  s = saveProject(s, project('hat'));
  s = must(saveNeed(s, need('n1', 'hat', 'mine', 20)));
  s = must(hold(s, 'n1', 'mylot', 20, 'h'));
  const own = sample.ownPart(s, ids);
  assert.equal(checkStash(own).ok, true);
  assert.equal(sample.hasSample(own), false, 'the flag drops');
  assert.deepEqual(own.yarns.map((y) => y.name).sort(), [fell.name, 'Yarn mine'].sort());
  assert.deepEqual(own.lots.map((l) => l.id).sort(), ['extra', 'mylot']);
  assert.deepEqual([own.projects.length, own.needs.length, own.holds.length], [1, 1, 1]);
});

test('9: a backup keeps the truth about sample yarn', () => {
  const read = (s) => readBackup(writeBackup(s, DEFAULT_SETTINGS, new Date())).stash;
  assert.equal(sample.hasSample(read(sample.sampleStash(TODAY))), true);
  assert.equal(sample.hasSample(read(stash1())), false);
});

test('13: a restore takes no hold that the app itself would refuse', () => {
  let s = shelf([['A', '11', 90]], 80);
  s = must(hold(s, 'n1', 'A', 50, 'h'));
  const lost = { ...s, needs: [{ ...N(s), used: 10, lotUsedId: null }] };
  assert.deepEqual(checkStash(lost), { ok: false, why: 'mixed-up' });
  assert.equal(checkStash({ ...lost, needs: [{ ...lost.needs[0], oneLot: false }] }).ok, true);
});

test('16: history from a day that has not come yet is ignored', () => {
  let s = saveYarn(EMPTY_STASH, yarn('y'));
  s = must(saveLot(s, lot('o', 'y', '1', 4)));
  const later = addDays(TODAY, 300);
  const nudge = planNudge({
    stash: s,
    today: TODAY,
    now: atHour(TODAY, 15),
    lastVisit: TODAY,
    usualHour: 18,
    settings: DEFAULT_SETTINGS,
    history: [
      {
        kind: 'oddment',
        subject: 'o',
        line: 0,
        day: later,
        at: atHour(later, 18),
        fate: 'ignored',
      },
    ],
    allowed: true,
  });
  assert.equal(nudge?.day, addDays(TODAY, 2));
});

test('17: formulas behind a line break, and dye lots that look like numbers or dates', () => {
  const evil = '\n=1+1';
  const s = saveYarn(shelf([['A', '11', 90]], 95), yarn('y', { name: evil, place: '\r\n@x' }));
  for (const csv of [stashCsv(s), shoppingCsv(s)]) assert.match(csv, /"'\n=1\+1"/);
  assert.match(stashCsv(s), /"'\r\n@x"/);
  const label = (text) =>
    stashCsv(shelf([['A', text, 90]], 80))
      .split('\r\n')[1]
      .split(',')[2];
  for (const text of [
    '0912',
    '1E5',
    '3-12',
    '12/3',
    '2026-01-02',
    '3.10',
    'MAR3',
    '123456789012345678',
  ])
    assert.equal(label(text), `'${text}`);
  for (const text of ['5120', 'B207', 'L4', '12A', '7']) assert.equal(label(text), text);
});

test('18: yarn from several lots is not called one lot', () => {
  let s = shelf(
    [
      ['A', '11', 50],
      ['B', '22', 40],
    ],
    80,
    { oneLot: false },
  );
  s = must(hold(s, 'n1', 'B', 30, 'b'));
  s = must(knitUp(s, 'b', 30));
  s = must(hold(s, 'n1', 'A', 50, 'a'));
  assert.equal(say(s).line, 'All set, from 2 lots');
  s = must(knitUp(s, 'a', 20));
  assert.equal(N(s).lotUsedId, null);
  assert.equal(say(s).line, 'All set, from several lots');
});

test('19: the search looks at places too', () => {
  const s = sample.sampleStash(TODAY);
  const found = shelves.findOnShelf(shelves.shelfOf(s), null, 'suitcase');
  assert.deepEqual(
    found.map((r) => r.yarn.colour),
    ['Natural'],
  );
});

test('20: one spelling, and no word that leaves out crochet', () => {
  const texts = [];
  const collect = (v) => {
    if (typeof v === 'string') texts.push(v);
    else if (typeof v === 'object' && v !== null) Object.values(v).forEach(collect);
  };
  Object.values(words).forEach(collect);
  for (const t of texts) {
    assert.doesNotMatch(t, /unlabelled|colour|metre/i, t);
    assert.doesNotMatch(t, /\bknit/i, t);
  }
});

test('a leftover ball by weight: rounded down to a tenth', () => {
  assert.equal(core.tenthsForGrams(35, 100), 3);
  assert.equal(core.tenthsForGrams(39.9, 100), 3);
  assert.equal(core.tenthsForGrams(30, 100), 3, 'no float creep');
  assert.equal(core.tenthsForGrams(7.5, 25), 3);
  assert.equal(core.tenthsForGrams(250, 100), 25);
  assert.equal(core.tenthsForGrams(0, 100), 0);
  for (const [g, per] of [
    [-1, 100],
    [50, null],
    [50, 0],
    [NaN, 100],
    [1e9, 1],
  ])
    assert.equal(core.tenthsForGrams(g, per), null);
});

test('a duplicate keeps what the maker decides and leaves the rest open', () => {
  const first = yarn('y', { note: 'itchy', place: 'Bin', shade: 'moss', metresPerSkein: 201.2 });
  assert.deepEqual(shelves.sameMake(first), {
    name: 'Yarn y',
    metresPerSkein: 201.2,
    gramsPerSkein: 100,
    place: 'Bin',
    colour: '',
    shade: null,
    note: '',
  });
});
