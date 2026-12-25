import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { labelProblems } from '../../../scripts/check-ui-copy.mjs';
import { boardSums, closedIn, dropOffRun } from '../src/logic/board.ts';
import { DEMO_PREFS, demoShop } from '../src/logic/demo.ts';
import { inspect } from '../src/logic/inspect.ts';
import { readMoney, sayMoney } from '../src/logic/money.ts';
import { USUAL } from '../src/logic/prefs.ts';
import { credit, EMPTY_SHOP, handOver, pull, saveCore, saveSupplier } from '../src/logic/shop.ts';
import { partChoices, windowEnd } from '../src/logic/tag.ts';
import { BACKUP_WORDS, FAULT_WORDS, MONEY_WORDS } from '../src/logic/words.ts';
import { must, TODAY } from './support/shop.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const sources = ['app', 'src'].flatMap((part) =>
  readdirSync(`${root}${part}`, { recursive: true })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => ({
      name: `${part}/${name}`,
      text: readFileSync(`${root}${part}/${name}`, 'utf8'),
    })),
);

test('the App Review steps give the sums they promise', () => {
  const eastgate = { id: 'e', name: 'Eastgate Parts', windowDays: 30, note: '' };
  const charge = readMoney('45', USUAL.coin.places).minor;
  const typed = {
    id: 'a',
    supplierId: 'e',
    part: 'Alternator',
    job: '',
    receipt: '',
    charge,
    bought: TODAY,
    returnBy: windowEnd(eastgate, TODAY),
    loggedAt: 1,
  };
  assert.ok(partChoices(EMPTY_SHOP).includes('Alternator'));
  let s = must(saveCore(must(saveSupplier(EMPTY_SHOP, eastgate)), typed, 'job', TODAY));
  const out = () => sayMoney(boardSums(s, TODAY, USUAL.warnDays).out, USUAL.coin);
  assert.equal(out(), '$45.00');
  s = must(pull(s, 'a', TODAY, TODAY));
  assert.equal(dropOffRun(s)[0].cores.length, 1);
  s = must(handOver(s, ['a'], TODAY, '', TODAY));
  assert.equal(out(), '$45.00');
  s = must(credit(s, 'a', readMoney('40', 2).minor, TODAY, TODAY));
  assert.equal(out(), '$0.00');
  const { credited, short } = closedIn(s, null);
  assert.deepEqual([credited, short], [4000, 500]);
});

test('the listing fits the store and claims nothing the app does not do', () => {
  Object.assign(process.env, {
    ASC_REVIEW_FIRST_NAME: 'A',
    ASC_REVIEW_LAST_NAME: 'B',
    ASC_REVIEW_PHONE: '1',
  });
  const config = createRequire(import.meta.url)('../store.config.js');
  const info = config.apple.info['en-US'];
  assert.ok(info.title.length <= 30 && info.subtitle.length <= 30);
  assert.ok(info.keywords.join(',').length <= 100);
  assert.equal(config.apple.release.automaticRelease, true);
  const all = `${info.description} ${info.promoText}`;
  assert.doesNotMatch(all, /guarantee|never lose|\bbest\b|tax|legal|!/i);
  assert.match(all, /anonymous usage statistics/);
});

test('labels stay within three words and every message explains itself in one or two sentences', () => {
  assert.deepEqual(
    sources.flatMap(({ name, text }) => labelProblems(text, name)),
    [],
  );
  for (const words of [FAULT_WORDS, MONEY_WORDS, BACKUP_WORDS].flatMap((w) => Object.values(w))) {
    assert.match(words, /^[A-Z].*\.$/s);
    assert.ok(words.length <= 110, words);
  }
});

test('no source has an any, a log line or a network call', () => {
  for (const { name, text } of sources)
    assert.doesNotMatch(text, /: any\b|as any\b|<any>|console\.|fetch\(|XMLHttpRequest/, name);
});

test('only constant names are counted, never content', () => {
  const calls = sources.flatMap(({ text }) =>
    [...text.matchAll(/track\(([^;]*)\);/g)].map((m) => m[1]),
  );
  assert.ok(calls.length >= 6);
  for (const call of calls)
    assert.match(
      call,
      /^'feature_used', \{\s*feature: (csv \? )?'[a-z_]+'( : '[a-z_]+')?,?\s*\}$/,
      call,
    );
});

test('the made-up shop for store pictures is sound and shows something in every bin', () => {
  const shop = demoShop(TODAY);
  assert.equal(inspect(shop.suppliers, shop.cores).bad, 0);
  const sums = boardSums(shop, TODAY, DEMO_PREFS.warnDays);
  assert.ok(Object.values(sums.bins).every((bin) => bin.count > 0));
  assert.ok(sums.risk > 0 && sums.risk < sums.out);
});

test('the currency mark on the settings page is the saved one, also after a restore', () => {
  const { text } = sources.find(({ name }) => name === 'app/settings.tsx');
  assert.doesNotMatch(text, /useState/);
  assert.match(text, /value=\{symbol\}/);
});
