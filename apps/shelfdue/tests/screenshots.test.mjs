import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { sampleShop } from '../src/domain/sample.ts';
import { actionsOf, standing } from '../src/domain/shop.ts';
import { dark } from '../src/ui/palette.ts';

const APP = new URL('../app/', import.meta.url);
const read = (name) =>
  JSON.parse(readFileSync(new URL(`../store/${name}`, import.meta.url), 'utf8'));

/** Every screen file under app/, as the route it answers to: groups like (tabs) and a trailing index drop out. */
function screens(dir = APP, above = []) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return screens(new URL(`${entry.name}/`, dir), [...above, entry.name]);
    const name = entry.name.replace(/\.tsx$/, '');
    if (name === entry.name || /^[_+]/.test(name)) return [];
    const segments = [...above, name].filter((s) => !/^\(.*\)$/.test(s));
    if (segments.at(-1) === 'index') segments.pop();
    return [{ segments, file: new URL(entry.name, dir) }];
  });
}
const SCREENS = screens();
/** The screen a path opens, with the values of its [name] segments. */
function screenOf(pathname) {
  const asked = pathname.split('/').filter(Boolean);
  for (const screen of SCREENS) {
    if (screen.segments.length !== asked.length) continue;
    const named = {};
    const fits = screen.segments.every((segment, i) => {
      const slot = /^\[(\w+)\]$/.exec(segment);
      if (slot) named[slot[1]] = asked[i];
      return slot !== null || segment === asked[i];
    });
    if (fits) return { ...screen, named };
  }
  return null;
}
/** The query parameters a screen reads, from its own useLocalSearchParams type. */
function accepted(file) {
  const typed = /useLocalSearchParams<\{([^}]*)\}>/.exec(readFileSync(file, 'utf8'));
  return typed ? [...typed[1].matchAll(/(\w+)\??:/g)].map((m) => m[1]) : [];
}

const open = (shop, id) => {
  const batch = shop.batches.find((b) => b.id === id);
  return batch !== undefined && !standing(batch, actionsOf(shop, id)).closed;
};
/** What each parameter must point at in the sample data, by screen. */
const IN_SAMPLE = {
  batch: { id: (shop, v) => shop.batches.some((b) => b.id === v) },
  fix: { id: (shop, v) => shop.batches.some((b) => b.id === v) },
  // A closed batch has nothing to mark down or pull: the screen would say "Nothing to enter".
  mark: { id: open, kind: (_shop, v) => v === 'markdown' || v === 'pull' },
  add: { product: (shop, v) => shop.products.some((x) => x.id === v && !x.retired) },
};
/** The log is dated from the day of the capture: late in a month, the first days of a year, a leap day. */
const TODAYS = ['2026-12-25', '2027-01-02', '2028-02-29'];

const lum = (hex) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('the screens are read from app/, tab groups included', () => {
  assert.ok(screenOf('/'), 'the first tab');
  assert.ok(screenOf('/losses'), 'a tab inside (tabs)');
  assert.ok(screenOf('/batch'), 'a screen on the stack');
  assert.equal(screenOf('/_layout'), null);
  assert.equal(screenOf('/nowhere'), null);
  assert.deepEqual(accepted(screenOf('/mark').file), ['id', 'kind']);
});

test('shots.json: five or six named shots, one of them dark, each with a short English caption', () => {
  const shots = read('shots.json');
  assert.ok(shots.length === 5 || shots.length === 6);
  assert.equal(new Set(shots.map((s) => s.name)).size, shots.length);
  assert.equal(new Set(shots.map((s) => s.path)).size, shots.length);
  assert.ok(shots.some((s) => s.appearance === 'dark'));
  shots.forEach((shot, i) => {
    assert.match(shot.name, /^\d{2}-[a-z][a-z0-9-]*$/);
    assert.equal(Number(shot.name.slice(0, 2)), i + 1, `${shot.name} is in order`);
    assert.deepEqual(
      Object.keys(shot).sort(),
      ['appearance', 'caption', 'name', 'path', 'waitMs'],
      shot.name,
    );
    assert.ok(['light', 'dark'].includes(shot.appearance), shot.name);
    assert.equal(shot.waitMs, 3000, shot.name);
    assert.deepEqual(Object.keys(shot.caption), ['en'], shot.name);
    const text = shot.caption.en;
    assert.equal(typeof text, 'string', shot.name);
    assert.ok(text.trim() === text && text.length > 0, shot.name);
    assert.ok([...text].length <= 40, `${shot.name}: ${text}`);
  });
});

test('every shot opens a real screen with parameters that exist in the sample data', () => {
  for (const today of TODAYS) {
    const shop = sampleShop(today);
    for (const shot of read('shots.json')) {
      const where = `${shot.name} on ${today}`;
      assert.ok(shot.path.startsWith('/') && !shot.path.startsWith('//'), where);
      const [pathname, query = ''] = shot.path.split('?');
      const screen = screenOf(pathname);
      assert.ok(screen, `${where}: no screen file for ${pathname}`);
      assert.deepEqual(screen.named, {}, `${where}: no check for a [name] segment yet`);
      const params = Object.fromEntries(new URLSearchParams(query));
      const reads = accepted(screen.file);
      for (const [key, value] of Object.entries(params)) {
        assert.ok(reads.includes(key), `${where}: ${pathname} does not read "${key}"`);
        const inSample = IN_SAMPLE[screen.segments.join('/')]?.[key];
        assert.ok(inSample, `${where}: no sample check for "${key}"`);
        assert.ok(inSample(shop, value, params), `${where}: ${key}=${value} is not in the sample`);
      }
    }
  }
});

test('frame.json takes its colours from the dark palette, text at 7:1 or more', () => {
  const frame = read('frame.json');
  assert.deepEqual(Object.keys(frame).sort(), ['accent', 'background', 'text']);
  for (const colour of Object.values(frame)) assert.match(colour, /^#[0-9A-F]{6}$/);
  assert.equal(frame.background, dark.steel);
  assert.equal(frame.text, dark.ink);
  assert.equal(frame.accent, dark.sticker);
  assert.ok(ratio(frame.text, frame.background) >= 7);
});
