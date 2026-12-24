import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shoppingCsv, stashCsv } from '../src/domain/csv.ts';
import { hold, saveLot, saveNeed, saveYarn } from '../src/domain/stash.ts';
import { lot, must, need, stash1, yarn } from './kit.mjs';

/** A strict RFC 4180 reader, written for the test. */
function parse(text) {
  const rows = [[]];
  let i = 0;
  while (i < text.length) {
    let value = '';
    if (text[i] === '"') {
      i += 1;
      for (;;) {
        if (text[i] === '"' && text[i + 1] === '"') {
          value += '"';
          i += 2;
        } else if (text[i] === '"') {
          i += 1;
          break;
        } else {
          value += text[i];
          i += 1;
        }
      }
    } else
      while (i < text.length && !',\r'.includes(text[i])) {
        value += text[i];
        i += 1;
      }
    rows.at(-1).push(value);
    if (text[i] === ',') i += 1;
    else {
      assert.equal(text.slice(i, i + 2), '\r\n', 'a row ends with CR LF');
      i += 2;
      if (i < text.length) rows.push([]);
    }
  }
  return rows;
}

test('one row per lot with on hand, held, free, place and metres', () => {
  let s = must(hold(stash1(), 'n1', 'C', 60, 'h'));
  s = saveYarn(s, { ...s.yarns[0], place: 'Blue bin' });
  const [head, ...rows] = parse(stashCsv(s));
  assert.deepEqual(head, [
    'Yarn',
    'Color',
    'Dye lot',
    'On hand',
    'Held',
    'Free',
    'Place',
    'Meters on hand',
  ]);
  assert.deepEqual(rows, [
    ['Yarn merino', 'Moss', '4471', '4', '0', '4', 'Blue bin', '800'],
    ['Yarn merino', 'Moss', '4502', '3', '0', '3', 'Blue bin', '600'],
    ['Yarn merino', 'Moss', '5120', '7', '6', '1', 'Blue bin', '1400'],
    ['Yarn merino', 'Moss', '', '1', '0', '1', 'Blue bin', '200'],
  ]);
});

test('a yarn without a lot is still listed, and an unknown length stays empty', () => {
  let s = saveYarn(stash1(), yarn('zephyr', { metresPerSkein: null }));
  assert.deepEqual(parse(stashCsv(s)).at(-1), ['Yarn zephyr', 'Moss', '', '0', '0', '0', '', '']);
  s = must(saveLot(s, lot('Z', 'zephyr', '9', 5)));
  assert.deepEqual(parse(stashCsv(s)).at(-1), [
    'Yarn zephyr',
    'Moss',
    '9',
    '0.5',
    '0',
    '0.5',
    '',
    '',
  ]);
});

test('commas, quotes and line breaks survive', () => {
  const odd = 'Wool, "best"\r\nof 2026';
  const s = saveYarn(stash1(), { ...stash1().yarns[0], name: odd, place: 'a\nb' });
  const row = parse(stashCsv(s))[1];
  assert.equal(row[0], odd);
  assert.equal(row[6], 'a\nb');
});

test('nothing can run as a formula', () => {
  for (const start of ['=', '+', '-', '@', '\t', '\r']) {
    const evil = `${start}HYPERLINK("http://x","y")`;
    let s = saveYarn(stash1(), { ...stash1().yarns[0], name: evil, colour: evil, place: evil });
    s = must(saveLot(s, { ...s.lots[0], dyeLot: evil }));
    s = must(saveNeed(s, need('n1', 'cardi', 'merino', 200)));
    s = { ...s, projects: [{ ...s.projects[0], name: evil }] };
    for (const text of [stashCsv(s), shoppingCsv(s)])
      for (const value of parse(text).flat())
        assert.doesNotMatch(value, /^[=+\-@\t\r]/, JSON.stringify(value));
    assert.ok(parse(stashCsv(s)).flat().includes(`'${evil}`), 'the text itself is kept');
  }
});

test('the shopping list names the lot to match and both amounts', () => {
  const s = must(saveNeed(stash1(), need('n1', 'cardi', 'merino', 85)));
  assert.deepEqual(parse(shoppingCsv(s)), [
    [
      'Project',
      'Yarn',
      'Color',
      'Dye lot to match',
      'Skeins of that lot',
      'Or skeins from a new lot',
    ],
    ['Project cardi', 'Yarn merino', 'Moss', '5120', '2', '9'],
  ]);
  assert.equal(parse(shoppingCsv(stash1())).length, 1, 'nothing to buy: only the head');
});
