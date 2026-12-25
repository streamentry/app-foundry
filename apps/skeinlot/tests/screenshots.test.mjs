import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { demoPath } from '../src/domain/demoPath.ts';
import { sampleStash } from '../src/domain/sample.ts';
import { SHELF } from '../src/strings.ts';
import { dark } from '../src/ui/palette.ts';

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../store/${name}`, import.meta.url), 'utf8'));

/** Every screen file under app/, as route segments: `(tabs)/log/[id].tsx` is ['log', '[id]'], `index.tsx` is []. */
function screens(folder = new URL('../app/', import.meta.url), above = []) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      const group = /^\(.+\)$/.test(entry.name);
      return screens(new URL(`${entry.name}/`, folder), group ? above : [...above, entry.name]);
    }
    const name = /^([^_+].*)\.tsx$/.exec(entry.name)?.[1];
    if (name === undefined) return [];
    return [name === 'index' ? above : [...above, name]];
  });
}

/** The screen a path opens, and what its `[id]` segments were given. Undefined when no screen file matches. */
function match(path, all) {
  const asked = path.split('/').filter((s) => s !== '');
  for (const screen of all) {
    if (screen.length !== asked.length) continue;
    if (!screen.every((s, i) => s.startsWith('[') || s === asked[i])) continue;
    const given = screen.flatMap((s, i) => (s.startsWith('[') ? [[s.slice(1, -1), asked[i]]] : []));
    return { screen: `/${screen.join('/')}`, given };
  }
  return undefined;
}

const stash = sampleStash('2026-12-25');
const among = (rows) => (id) => rows.some((r) => r.id === id);
/** The three views of the front page (VIEWS in src/views/Masthead.tsx, one tab each). */
const view = (name) => Object.keys(SHELF.tabs).includes(name);
/** What each screen in the shots must be given in its path, and whether the sample stash has it. */
const PARAMS = {
  '/yarn': { id: among(stash.yarns) },
  '/project': { id: among(stash.projects) },
  '/knit': { id: among(stash.holds) },
};
/** Read when given, not needed. */
const OPTIONAL = { '/': { view } };

test('the screens are read from app/', () => {
  const all = screens().map((s) => `/${s.join('/')}`);
  assert.ok(all.includes('/') && all.includes('/yarn') && all.includes('/need-edit'));
  assert.ok(!all.some((s) => s.includes('_layout')));
  for (const screen of Object.keys(PARAMS)) assert.ok(all.includes(screen), screen);
});

test('shots.json: five or six named shots, light and dark, with a short English caption', () => {
  const shots = read('shots.json');
  assert.ok(shots.length === 5 || shots.length === 6);
  assert.equal(new Set(shots.map((s) => s.name)).size, shots.length);
  assert.ok(shots.some((s) => s.appearance === 'dark'));
  shots.forEach((shot, i) => {
    assert.match(shot.name, /^\d{2}-[a-z][a-z0-9-]*$/);
    assert.ok(shot.name.startsWith(`${String(i + 1).padStart(2, '0')}-`), shot.name);
    assert.ok(['light', 'dark'].includes(shot.appearance), shot.name);
    assert.equal(shot.waitMs, 3000, shot.name);
    assert.deepEqual(Object.keys(shot.caption), ['en'], shot.name);
    assert.equal(typeof shot.caption.en, 'string', shot.name);
    assert.ok(shot.caption.en.trim() !== '' && [...shot.caption.en].length <= 40, shot.name);
    assert.deepEqual(
      Object.keys(shot).sort(),
      ['appearance', 'caption', 'name', 'path', 'waitMs'],
      shot.name,
    );
  });
});

test('every shot opens a real screen with ids from the sample stash', () => {
  const all = screens();
  for (const shot of read('shots.json')) {
    assert.equal(typeof shot.path, 'string', shot.name);
    assert.ok(shot.path.startsWith('/'), shot.name);
    const [path, query = ''] = shot.path.split('?');
    const found = match(path, all);
    assert.ok(found, `${shot.name}: no screen file for ${path}`);
    const needed = PARAMS[found.screen] ?? {};
    const known = { ...needed, ...OPTIONAL[found.screen] };
    for (const [key, value] of [...found.given, ...new URLSearchParams(query)]) {
      assert.ok(known[key], `${shot.name}: ${found.screen} reads no "${key}"`);
      assert.ok(known[key](value), `${shot.name}: the sample stash has no ${key} "${value}"`);
    }
    for (const key of Object.keys(needed))
      assert.ok(
        found.given.some(([k]) => k === key) || new URLSearchParams(query).has(key),
        `${shot.name}: ${found.screen} needs "${key}"`,
      );
  }
});

test('the route check refuses what is not there', () => {
  const all = screens();
  assert.equal(match('/nowhere', all), undefined);
  assert.equal(match('/yarn/extra', all), undefined);
  assert.deepEqual(match('/', all), { screen: '/', given: [] });
  assert.deepEqual(match('/a/7', [['a', '[id]']]), { screen: '/a/[id]', given: [['id', '7']] });
  assert.equal(among(stash.yarns)('fell'), false, 'sample ids carry their mark');
  assert.equal(among(stash.yarns)('sample-fell'), true);
  assert.equal(view('buy'), true);
  assert.equal(view('sold'), false);
});

test('the demo route is followed in a screenshot build on iOS only', () => {
  assert.equal(demoPath('1', 'ios', '/yarn?id=sample-fell'), '/yarn?id=sample-fell');
  assert.equal(demoPath(undefined, 'ios', '/yarn?id=sample-fell'), null, 'a store build');
  assert.equal(demoPath('0', 'ios', '/settings'), null);
  assert.equal(demoPath('1', 'android', '/settings'), null);
  assert.equal(demoPath('1', 'ios', '/'), null, 'the first screen is already there');
  assert.equal(demoPath('1', 'ios', undefined), null);
  assert.equal(demoPath('1', 'ios', 7), null);
  assert.equal(demoPath('1', 'ios', 'settings'), null);
  assert.equal(demoPath('1', 'ios', 'https://example.com'), null);
});

const part = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const bright = (hex) =>
  [0.2126, 0.7152, 0.0722].reduce(
    (sum, w, i) => sum + w * part(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255),
    0,
  );
const contrast = (a, b) => {
  const [x, y] = [bright(a), bright(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

test('frame.json: colours of the dark palette, caption at 7:1 or more', () => {
  const frame = read('frame.json');
  assert.deepEqual(Object.keys(frame).sort(), ['accent', 'background', 'text']);
  for (const colour of Object.values(frame)) assert.match(colour, /^#[0-9A-F]{6}$/);
  assert.equal(frame.background, dark.felt);
  assert.equal(frame.text, dark.ink);
  assert.equal(frame.accent, dark.madder);
  assert.ok(contrast(frame.text, frame.background) >= 7);
});
