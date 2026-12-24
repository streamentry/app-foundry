import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import {
  EMPTY_REVIEW_STATE,
  recordCompletion,
  reviewDue,
} from '../../../packages/review-request/src/core.ts';
import { checkTests } from '../src/domain/check.ts';
import { byWeight } from '../src/domain/costs.ts';
import { addDays, atHour } from '../src/domain/days.ts';
import { figures } from '../src/domain/figures.ts';
import { sampleTests } from '../src/domain/sample.ts';
import { spokenBar, spokenWeight } from '../src/domain/spoken.ts';
import { WHY } from '../src/domain/why.ts';
import * as words from '../src/words.ts';
import { readWeight } from '../src/domain/typed.ts';
import { line, shoulder, test1, TODAY } from './kit.mjs';

const texts = [];
const collect = (v) => {
  if (typeof v === 'string') texts.push(v);
  else if (typeof v === 'object' && v !== null) Object.values(v).forEach(collect);
};
Object.values(words).forEach(collect);
collect(WHY);

test('button labels have one to three words and begin with a letter', () => {
  for (const label of Object.values(words.DO)) {
    assert.ok(label.split(' ').length <= 3, label);
    assert.match(label, /^[A-Z]/);
  }
});

test('no shouting, no false claims, no advice the app cannot give', () => {
  for (const t of texts) {
    assert.doesNotMatch(t, /!|\p{Extended_Pictographic}/u, t);
    assert.doesNotMatch(
      t,
      /no analytics|nothing leaves|no data|compliant|certif|safe to eat|\btax\b/i,
      t,
    );
  }
});

test('one spelling', () => {
  for (const t of texts) assert.doesNotMatch(t, /colour|kilogramme|cancelled|byproduct/, t);
});

test('weights and the bar are spoken with their unit', () => {
  assert.equal(spokenWeight(5_780, 'kg'), '5.780 kilograms');
  assert.equal(spokenWeight(4_536, 'lb'), '10.00 pounds');
  assert.equal(
    spokenBar(shoulder()),
    '10.000 kilograms in. 7.000 kilograms cuts. 1.500 kilograms by-products. 1.000 kilograms waste. 0.500 kilograms still on the block.',
  );
  assert.match(spokenBar(shoulder({ grams: 9_000 })), /0\.500 kilograms more out than in\.$/);
  assert.equal(spokenBar(test1()), '10.000 kilograms in. 10.000 kilograms still on the block.');
});

test('the tests in the store pictures are valid, and show a price that is too low', () => {
  const tests = sampleTests(TODAY);
  assert.equal(checkTests(tests).ok, true);
  assert.equal(tests.filter((t) => t.status === 'open').length, 1);
  assert.ok(figures(tests[0]).left > 0);
});

test('a rating is asked for after three closed tests on three days, not before', () => {
  let state = EMPTY_REVIEW_STATE;
  const close = (day) => (state = recordCompletion(state, atHour(day, 17)));
  const due = (day) => reviewDue(state, '1.0.0', atHour(day, 18));
  for (let i = 0; i < 3; i += 1) close(TODAY);
  assert.equal(due(TODAY), false, 'three on one day');
  close(addDays(TODAY, 1));
  assert.equal(due(addDays(TODAY, 1)), false);
  close(addDays(TODAY, 2));
  assert.equal(due(addDays(TODAY, 2)), true);
});

const listing = () => {
  const names = ['FIRST_NAME', 'LAST_NAME', 'PHONE'].map((n) => `ASC_REVIEW_${n}`);
  for (const n of names) process.env[n] = 'test';
  return createRequire(import.meta.url)('../store.config.js').apple;
};

test('the store listing fits its limits and goes live by itself', () => {
  const { info, release, review, version } = listing();
  const en = info['en-US'];
  assert.equal(version, '1.0.0');
  assert.equal(release.automaticRelease, true);
  assert.equal(en.title, 'Cutweigh: Meat Yield Test');
  assert.ok(
    en.description.length <= 4_000 && review.notes.length <= 4_000,
    `${review.notes.length}`,
  );
  assert.match(review.notes, /Anonymous usage statistics/);
  assert.match(en.description, /anonymous usage statistics/i);
});

test('the steps for the reviewer come out the same in kilos and in pounds', () => {
  const { info, review } = listing();
  for (const unit of ['kg', 'lb']) {
    const g = (text) => readWeight(text, unit);
    const lines = [line('cut', 'Loin', g('7'), 1_450), line('byproduct', 'Bone', g('1.5'), 200)];
    const t = test1({ unit, grams: g('10'), lines });
    const w = byWeight(t).value;
    assert.deepEqual([w.perUnit, w.cuts[0].margin], [1_100, 241], unit);
    assert.equal(figures(t).yield.value, 850, unit);
  }
  // Bone has no price until the reviewer sets one, and until then it is not saleable.
  const lines = [line('cut', 'Loin', 7_000), line('byproduct', 'Bone', 1_500)];
  assert.equal(figures(test1({ lines })).yield.value, 700);
  assert.ok(review.notes.indexOf('70.0%') < review.notes.indexOf('Close ticket'));
  assert.ok(review.notes.indexOf('85.0%') > review.notes.indexOf('type 2 for Bone'));
  for (const text of ['11.00', '24.1%']) assert.ok(review.notes.includes(text), text);
  assert.ok(info['en-US'].description.includes('11.00'));
});

test('app.json and the listing name the same app', () => {
  const { expo } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  assert.equal(expo.ios.bundleIdentifier, 'app.runlumi.tiniapps.cutweigh');
  assert.equal(expo.android.package, expo.ios.bundleIdentifier);
  const asked = JSON.stringify(expo.android.permissions);
  assert.doesNotMatch(asked, /CAMERA|LOCATION/);
});
