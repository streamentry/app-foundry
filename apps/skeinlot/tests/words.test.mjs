import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  hold,
  knitUp,
  plan,
  saveLot,
  saveNeed,
  saveProject,
  saveYarn,
  shoppingList,
} from '../src/domain/stash.ts';
import { findOnShelf, needsOf, placesOf, projectRows, shelfOf } from '../src/domain/shelf.ts';
import { readMeasure } from '../src/domain/measure.ts';
import { sampleStash } from '../src/domain/sample.ts';
import { yarnTotals } from '../src/domain/stash.ts';
import { ALERT, BUY, DO, lotCheck, shoppingText, skeins, SPOKEN, YARN } from '../src/strings.ts';
import { pickTo } from '../src/domain/strip.ts';
import { EMPTY_STASH } from '../src/domain/types.ts';
import { lot, must, need, project, stash1, TODAY, yarn } from './kit.mjs';

const N = (s, id = 'n1') => s.needs.find((n) => n.id === id);
const say = (s, id = 'n1') =>
  lotCheck(plan(s, N(s, id)), N(s, id), (l) => s.lots.find((x) => x.id === l).dyeLot);
const asks = (amount, over) =>
  must(saveNeed(stash1(), need('n1', 'cardi', 'merino', amount, over)));

test('button labels are one to three words and start with a letter', () => {
  for (const label of Object.values(DO)) {
    assert.ok(label.split(' ').length <= 3, label);
    assert.match(label, /^[A-Z]/);
  }
});

test('the lot check says yes and names the lot', () => {
  assert.deepEqual(say(stash1()), { tone: 'yes', line: 'One lot covers it: 5120', also: [] });
  let s = must(hold(stash1(), 'n1', 'C', 60, 'h'));
  assert.equal(say(s).line, 'All set in lot 5120');
  s = must(knitUp(s, 'h', 60));
  assert.equal(say(s).line, 'All worked in');
  assert.equal(say(must(hold(stash1(), 'n1', 'C', 20, 'h'))).line, 'Lot 5120 covers the rest');
  assert.equal(say(asks(60, { oneLot: false })).line, 'Enough, from 3 lots');
  assert.equal(say(asks(10, { oneLot: false })).line, 'Enough on the shelf');
  let u = stash1();
  for (const id of ['A', 'B', 'C'])
    u = must(saveLot(u, { ...u.lots.find((l) => l.id === id), onHand: 0 }));
  u = must(saveLot(u, lot('U', 'merino', '', 70, 4)));
  assert.equal(say(u).line, 'One lot covers it, but its label is lost');
});

test('the lot check says how short and gives the ways out', () => {
  assert.deepEqual(say(asks(85)), {
    tone: 'short',
    line: 'Short 1.5 in lot 5120',
    also: ['Buy 2 of 5120, or 9 from one new lot.', 'There is enough if you mix lots.'],
  });
  assert.deepEqual(say(asks(200)).also, ['Buy 13 of 5120, or 20 from one new lot.']);
  let s = must(knitUp(must(hold(stash1(), 'n1', 'A', 20, 'h')), 'h', 20));
  assert.deepEqual(say(s), {
    tone: 'short',
    line: 'Short 2 in lot 4471',
    also: ['Buy 2 of 4471. It was begun in this lot.', 'There is enough if you mix lots.'],
  });
  assert.deepEqual(say(asks(200, { oneLot: false })), {
    tone: 'short',
    line: 'Short 5 skeins',
    also: ['Buy 5, any lot.'],
  });
});

test('without a label to match, mixing or one new lot are the ways out', () => {
  let s = stash1();
  for (const id of ['A', 'B', 'C'])
    s = must(saveLot(s, { ...s.lots.find((l) => l.id === id), dyeLot: '', onHand: 20 }));
  assert.deepEqual(say(s), {
    tone: 'short',
    line: 'Enough only if you mix lots',
    also: ['Or: buy 6 from one lot.'],
  });
  s = must(saveNeed(s, { ...N(s), amount: 90 }));
  assert.deepEqual(say(s), {
    tone: 'short',
    line: 'Not enough in one lot',
    also: ['No label on 2 skeins, so no shop can match that yarn.', 'Buy 9 from one lot.'],
  });
  s = must(hold(s, 'n1', 'A', 20, 'h'));
  assert.deepEqual(say(s).also, ['No label, so no shop can match it.']);
});

test('the shopping list line', () => {
  const line = (s) => BUY.line(shoppingList(s)[0], N(s));
  assert.deepEqual(line(asks(85)), ['2 skeins of lot 5120', 'or 9 from one new lot']);
  assert.deepEqual(line(asks(200, { oneLot: false })), ['5 skeins', 'any lot']);
});

test('the list as a message', () => {
  assert.equal(
    shoppingText(asks(85)),
    'Yarn to buy\n\nYarn merino, Moss\n2 skeins of lot 5120, or 9 from one new lot\nFor Project cardi',
  );
});

test('lengths and weights as typed', () => {
  assert.deepEqual(['', ' 200 ', '49,5', '0', '-3', 'abc', '1.25', '123456'].map(readMeasure), [
    null,
    200,
    49.5,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
});

test('one skein is a skein, and a hold is spoken', () => {
  assert.equal(skeins(10), '1 skein');
  assert.equal(skeins(15), '1.5 skeins');
  assert.equal(SPOKEN.strip(45, 30), '4.5 skeins, 3 held');
  assert.equal(YARN.freeOf(10, 40), 'skein free of 4 skeins');
  assert.equal(YARN.freeOf(25, 40), 'skeins free of 4 skeins');
  assert.match(ALERT.drop(10)[1], /1 skein\. That skein will/);
  assert.match(ALERT.deleteYarn('X', 1)[1], /Its 1 lot goes with it/);
});

test('the shelf: same counts as the core, sorted, searched, filtered', () => {
  const s = sampleStash(TODAY);
  const shelf = shelfOf(s);
  assert.equal(shelf.length, s.yarns.length);
  for (const row of shelf) {
    const t = yarnTotals(s, row.yarn.id);
    assert.deepEqual(
      [row.onHand, row.held, row.free, row.lots.length],
      [t.onHand, t.held, t.free, t.lots],
    );
  }
  assert.deepEqual(
    shelf.slice(0, 2).map((r) => r.yarn.colour),
    ['Bracken', 'Spruce'],
  );
  assert.deepEqual(placesOf(s), ['Blue bin', 'Sock drawer', 'Suitcase', 'Top shelf']);
  assert.deepEqual(
    findOnShelf(shelf, 'blue bin', 'fell').map((r) => r.yarn.id),
    ['sample-fell', 'sample-pine'],
  );
  assert.deepEqual(
    findOnShelf(shelf, null, 'b207').map((r) => r.yarn.id),
    ['sample-harbour'],
  );
  assert.deepEqual(
    findOnShelf(shelf, null, 'merino spruce').map((r) => r.yarn.id),
    ['sample-pine'],
  );
  assert.equal(findOnShelf(shelf, null, ' '), shelf);
  assert.equal(findOnShelf(shelf, 'attic', '').length, 0);
});

test('projects: in work first, with a verdict each', () => {
  const rows = projectRows(sampleStash(TODAY));
  assert.deepEqual(
    rows.map((r) => [r.project.id, r.verdict]),
    [
      ['sample-cardigan', 'covered'],
      ['sample-blanket', 'short'],
      ['sample-shawl', 'ready'],
      ['sample-pullover', 'short'],
      ['sample-socks', 'closed'],
    ],
  );
  const bare = saveProject(stash1(), project('new'));
  assert.equal(projectRows(bare).find((r) => r.project.id === 'new').verdict, 'empty');
  assert.equal(needsOf(bare, 'cardi').length, 1);
});

test('300 yarns, 900 lots and 100 projects are worked out quickly', () => {
  const s = {
    yarns: Array.from({ length: 300 }, (_, i) => yarn(`y${i}`)),
    lots: Array.from({ length: 900 }, (_, i) => lot(`l${i}`, `y${i % 300}`, String(i), 40, i)),
    projects: Array.from({ length: 100 }, (_, i) => project(`p${i}`, { createdAt: i })),
    needs: Array.from({ length: 200 }, (_, i) => need(`n${i}`, `p${i % 100}`, `y${i}`, 60)),
    holds: Array.from({ length: 200 }, (_, i) => ({
      id: `h${i}`,
      needId: `n${i}`,
      lotId: `l${i}`,
      amount: 30,
    })),
  };
  const started = performance.now();
  shelfOf(s);
  projectRows(s);
  shoppingList(s);
  assert.ok(performance.now() - started < 250, `${performance.now() - started} ms`);
});

test('the steps given to App Review lead where they say', () => {
  let s = saveYarn(EMPTY_STASH, yarn('fell', { name: 'Fell Merino' }));
  s = must(saveLot(s, lot('l', 'fell', '5120', pickTo(0, 6, 99990))));
  assert.equal(YARN.freeOf(70, 70), 'skeins free of 7 skeins');
  s = saveProject(s, project('p', { name: 'Cardigan' }));
  s = must(saveNeed(s, need('n1', 'p', 'fell', pickTo(0, 5, 99990))));
  assert.equal(say(s).line, 'One lot covers it: 5120');
  s = must(hold(s, 'n1', 'l', 60, 'h'));
  s = must(knitUp(s, 'h', 10));
  s = must(saveNeed(s, { ...N(s), amount: pickTo(60, 7, 99990) }));
  assert.equal(say(s).line, 'Short 1 in lot 5120');
  assert.equal(BUY.line(shoppingList(s)[0], N(s))[0], '1 skein of lot 5120');
});

test('the examples on the product page are what the app says', () => {
  const shelf = (amount) => {
    let s = saveYarn(EMPTY_STASH, yarn('y'));
    for (const [id, onHand] of [
      ['5120', 70],
      ['4471', 40],
      ['4502', 30],
    ])
      s = must(saveLot(s, lot(id, 'y', id, onHand)));
    s = saveProject(s, project('p'));
    return say(must(saveNeed(s, need('n1', 'p', 'y', amount))));
  };
  assert.equal(shelf(60).line, 'One lot covers it: 5120');
  assert.deepEqual(
    [shelf(85).line, ...shelf(85).also],
    [
      'Short 1.5 in lot 5120',
      'Buy 2 of 5120, or 9 from one new lot.',
      'There is enough if you mix lots.',
    ],
  );
  assert.equal(shelf(30).line, 'One lot covers it: 4502');
});
