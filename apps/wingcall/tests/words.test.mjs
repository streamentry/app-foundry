import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import * as words from '../src/strings.ts';
import { runChecks } from '../src/domain/checks.ts';
import { changeBefore } from '../src/domain/timeline.ts';
import { DEFAULT_HOUSE } from '../src/domain/house.ts';
import { sampleRecital } from '../src/domain/sample.ts';
import { DAY, HOUSE, act, pause, recital } from './kit.mjs';

const root = new URL('../', import.meta.url);
const texts = [];
(function collect(v) {
  if (typeof v === 'string') texts.push(v);
  else if (typeof v === 'object' && v !== null) Object.values(v).forEach(collect);
})(words);

test('one voice: no shouting, no filler, no empty line', () => {
  assert.ok(texts.length > 100);
  for (const t of texts) {
    assert.doesNotMatch(t, /!|\p{Extended_Pictographic}|please try again|oops|awesome/iu, t);
    assert.ok(t.trim().length > 0);
  }
});

test('buttons have one to three words', () => {
  for (const [name, label] of Object.entries(words.DO))
    assert.ok(label.split(/\s+/).length <= 3, `${name}: ${label}`);
});

test('the verdict in words, exactly right and to the minute', () => {
  const v = (over, guesses = 0) => words.verdictWords({ end: 1012, over }, guesses, false);
  assert.deepEqual(v(8), { ends: 'Ends 4:52 pm', note: '8 min over', tone: 'late' });
  assert.deepEqual(v(0), { ends: 'Ends 4:52 pm', note: 'Right on target', tone: 'good' });
  assert.deepEqual(v(-1), { ends: 'Ends 4:52 pm', note: '1 min to spare', tone: 'good' });
  assert.deepEqual(v(null), { ends: 'Ends 4:52 pm', note: null, tone: 'plain' });
  assert.equal(v(8, 2).ends, 'Ends about 4:52 pm');
});

test('drift in words: within half a minute is on time', () => {
  assert.deepEqual([0, 29, -29].map(words.driftWords), Array(3).fill('On time'));
  assert.deepEqual([30, 360, -61, 7260].map(words.driftWords), [
    '1 min behind',
    '6 min behind',
    '1 min ahead',
    '2 h 1 min behind',
  ]);
});

test('every check and every change has its sentence', () => {
  const s = sampleRecital(DAY);
  const all = [
    ...runChecks(s, DEFAULT_HOUSE),
    ...runChecks(
      recital([
        act('a', { performers: ['Ada', 'ada'], level: 5 }),
        act('b', { performers: ['Ada'], level: 2, seconds: null }),
        act('c', { performers: ['Bo'], accompanist: 'Ada' }),
        act('d'),
        act('e', { performers: ['Bo'], seconds: 3600 }),
        act('f', { seconds: 3600 }),
      ]),
      HOUSE,
    ),
  ];
  const kinds = new Set(all.map((c) => c.kind));
  assert.equal(kinds.size, 8, [...kinds].join());
  for (const c of all) assert.doesNotMatch(words.checkWords(c).join(' '), /undefined|null|NaN/);
  const items = [
    pause('w', 'welcome', 60),
    act('a'),
    act('b'),
    act('c', { setupId: 'cello' }),
    pause('i'),
    act('d', { change: 4 }),
    pause('p', 'photo'),
  ];
  items.push(act('e', { setupId: 'violin' }));
  items.forEach((_, i) => {
    const line = words.changeWords(changeBefore(items, i, HOUSE), HOUSE);
    assert.doesNotMatch(line, /undefined|null|Unknown/);
  });
});

test('the suggestion explains itself, also when it costs time', () => {
  const say = (saved, clashes) =>
    words.suggestionWords({
      saved,
      moved: 5,
      pinned: 1,
      before: { clashes, changes: 9, seconds: 0 },
      after: { clashes: 0, changes: 4, seconds: 0 },
    });
  assert.equal(say(252, 0).headline, 'Saves 4 min 12 s');
  assert.match(say(-60, 1).headline, /Costs 1 min/);
  assert.match(say(0, 1).headline, /Same length/);
  assert.ok(say(252, 1).reasons.some((r) => /from 9 to 4/.test(r)));
  assert.ok(say(252, 1).reasons.some((r) => /apart/.test(r)));
  assert.ok(say(252, 1).reasons.some((r) => /pinned/i.test(r)));
});

test('the listing: lengths, honest claims, and buttons that exist', () => {
  for (const k of ['ASC_REVIEW_FIRST_NAME', 'ASC_REVIEW_LAST_NAME']) process.env[k] ??= 'x';
  process.env.ASC_REVIEW_PHONE ??= '+10000000000';
  const { apple } = createRequire(import.meta.url)('../store.config.js');
  const info = apple.info['en-US'];
  assert.ok(info.title.length <= 30 && info.subtitle.length <= 30);
  assert.equal(apple.release.automaticRelease, true);
  const { notes } = apple.review;
  assert.doesNotMatch(
    info.description + info.promoText + notes,
    /best|guarantee|AI-powered|syncs|certif(?!icates)|for kids|perfect/i,
  );
  assert.match(info.description, /names/i, 'says where the names stay');
  for (const label of ['Add recital', 'Open sample', 'Suggest', 'Apply order', 'Papers', 'Run'])
    assert.ok(notes.includes(label) && texts.includes(label), label);
  assert.match(notes, /local notifications/i);
});

test('no billing, no other icon set, no other analytics, no direct colors on the screens', () => {
  const files = ['app', 'src'].flatMap((dir) =>
    readdirSync(new URL(dir, root), { recursive: true })
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => [f, readFileSync(new URL(`${dir}/${f}`, root), 'utf8')]),
  );
  assert.ok(files.length > 30);
  for (const [name, code] of files) {
    assert.doesNotMatch(code, /expo-iap|vector-icons|PanResponder|fetch\(|console\.log/, name);
    if (name.endsWith('.tsx')) assert.doesNotMatch(code, /'#[0-9a-f]{3,8}'/i, name);
  }
});
