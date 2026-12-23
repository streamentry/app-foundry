import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { hasTallScript, lineStyle } from '../src/ui/tallScript.ts';

const dir = new URL('../src/i18n/locales/', import.meta.url);
const today = (tag) => JSON.parse(readFileSync(new URL(`${tag}.json`, dir), 'utf8'))['nav.today'];

/** Measured with the system fonts: in these languages a line set for Latin letters cuts marks off. */
const CUT = ['ar', 'bn', 'fa', 'gu', 'hi', 'km', 'kn', 'lo', 'ml', 'mr', 'my', 'ne', 'or', 'pa', 'ta', 'te', 'th', 'ur'];

test('languages whose letters outgrow a Latin line are recognised', () => {
  for (const tag of CUT) assert.equal(hasTallScript(today(tag)), true, tag);
});

test('every other language keeps the designed line height', () => {
  const others = readdirSync(dir).map((f) => f.replace('.json', '')).filter((tag) => !CUT.includes(tag) && tag !== 'si');
  assert.equal(others.length, 51);
  for (const tag of others) assert.equal(hasTallScript(today(tag)), false, tag);
});

test('the script is found in what a text element holds, not only in a plain string', () => {
  assert.equal(hasTallScript(['Fridge 1', ' · ', 'วันนี้']), true);
  assert.equal(hasTallScript(['5.0', null, false, ['°C']]), false);
  assert.equal(hasTallScript(38.5), false);
  assert.equal(hasTallScript(undefined), false);
});

test('a tall script drops the fixed line height and nothing else', () => {
  const title = Object.freeze({ fontSize: 34, lineHeight: 41, color: 'black' });
  assert.deepEqual(lineStyle(title, 'วันนี้'), { fontSize: 34, lineHeight: undefined, color: 'black' });
  assert.equal(lineStyle(title, 'Today'), title);
  assert.equal(lineStyle(undefined, 'Today'), undefined);
});

test('the style stays one flat object, so a reused row that turns Thai has its old line height cleared', () => {
  // React Native compares two style arrays item by item and would never notice that a line height went away.
  const styles = ['Fridge 1', 'ตู้เย็น'].map((name) => lineStyle({ fontSize: 17, lineHeight: 22 }, name));
  assert.ok(styles.every((style) => !Array.isArray(style)));
  assert.ok('lineHeight' in styles[1] && styles[1].lineHeight === undefined);
});
