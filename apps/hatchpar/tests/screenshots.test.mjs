import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { sampleTruck } from '../src/demoTruck.ts';
import { demoPath } from '../src/domain/demoPath.ts';
import { openDay } from '../src/domain/truck.ts';
import { dark } from '../src/ui/palette.ts';

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../store/${name}`, import.meta.url), 'utf8'));
const truck = sampleTruck('2026-12-14');
const today = openDay(truck);
const has = (list, id) => list.some((x) => x.id === id);

/** Every screen file under app/, as route segments: groups such as (tabs) and index files drop out. */
function screens(folder = new URL('../app/', import.meta.url), prefix = []) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      const group = /^\(.+\)$/.test(entry.name);
      return screens(new URL(`${entry.name}/`, folder), group ? prefix : [...prefix, entry.name]);
    }
    const name = entry.name.match(/^(.+)\.(tsx|ts|jsx|js)$/)?.[1];
    if (!name || name.startsWith('_') || name.startsWith('+')) return [];
    return [name === 'index' ? prefix : [...prefix, name]];
  });
}

/** The screen a path opens and all its parameters, from [id] segments and from the query. */
function resolve(path) {
  const [pathname, query = ''] = path.split('?');
  const parts = pathname.split('/').filter(Boolean);
  const dynamic = (s) => s.match(/^\[(.+)\]$/)?.[1];
  const route = screens().find(
    (r) => r.length === parts.length && r.every((s, i) => dynamic(s) || s === parts[i]),
  );
  if (!route) return null;
  const params = Object.fromEntries(new URLSearchParams(query));
  route.forEach((s, i) => {
    if (dynamic(s)) params[dynamic(s)] = parts[i];
  });
  return { screen: `/${route.join('/')}`, params };
}

/** What each screen reads from its route, checked against the sample data. A screen not listed takes nothing. */
const PARAMS = {
  // The sheet for one pan of the open day.
  '/line': { id: (v) => today.lines.some((l) => l.itemId === v) && has(truck.items, v) },
  // Without an id it closes the open day; with one it corrects a finished day.
  '/close': { id: (v) => truck.days.some((d) => d.id === v && d.closedAt !== null) },
  '/item-form': { id: (v) => has(truck.items, v) },
  '/pitch-form': { id: (v) => has(truck.pitches, v) },
};
const REQUIRED = { '/line': ['id'], '/pitch-form': ['id'] };

test('the route reader finds real screens and nothing else', () => {
  const all = screens().map((r) => `/${r.join('/')}`);
  assert.ok(all.includes('/') && all.includes('/close') && all.includes('/line'));
  assert.ok(!all.some((r) => r.includes('_layout')));
  assert.deepEqual(resolve('/line?id=pork'), { screen: '/line', params: { id: 'pork' } });
  assert.equal(resolve('/nowhere'), null);
  assert.equal(resolve('/line/pork'), null);
});

test('shots.json: five or six shots with unique names, real routes and sample ids', () => {
  const shots = read('shots.json');
  assert.ok(shots.length === 5 || shots.length === 6);
  assert.equal(new Set(shots.map((s) => s.name)).size, shots.length);
  assert.ok(shots.some((s) => s.appearance === 'dark'));
  shots.forEach((shot, i) => {
    assert.match(shot.name, new RegExp(`^0${i + 1}-[a-z][a-z0-9-]*$`));
    assert.ok(shot.appearance === 'light' || shot.appearance === 'dark', shot.name);
    assert.equal(shot.waitMs, 3000, shot.name);
    assert.ok(typeof shot.path === 'string' && shot.path.startsWith('/'), shot.name);
    const found = resolve(shot.path);
    assert.ok(found, `${shot.name}: ${shot.path} is not a screen under app/`);
    const known = PARAMS[found.screen] ?? {};
    for (const key of REQUIRED[found.screen] ?? [])
      assert.ok(key in found.params, `${shot.name} needs ${key}`);
    for (const [key, value] of Object.entries(found.params)) {
      assert.ok(known[key], `${shot.name}: ${found.screen} does not read "${key}"`);
      assert.ok(
        known[key](value, found.params),
        `${shot.name}: ${key}=${value} is not sample data`,
      );
    }
  });
});

test('captions are English only, not empty and at most 40 characters', () => {
  for (const shot of read('shots.json')) {
    assert.deepEqual(Object.keys(shot.caption), ['en'], shot.name);
    const text = shot.caption.en;
    assert.ok(typeof text === 'string' && text.trim() === text && text !== '', shot.name);
    assert.ok([...text].length <= 40, `${shot.name}: ${text}`);
  }
});

test('the sample truck has what the shots show', () => {
  assert.equal(today.id, 'demo-now');
  assert.equal(today.date, '2026-12-14');
  assert.ok(today.lines.some((l) => l.make > 0 && !l.done) && today.lines.some((l) => l.done));
  const closed = truck.days.filter((d) => d.closedAt !== null);
  assert.deepEqual(
    closed.map((d) => d.id),
    ['demo-15', 'demo-12', 'demo-8', 'demo-1'],
  );
  const ranOut = (d) => d.lines.filter((l) => l.out?.soldAt != null).map((l) => l.itemId);
  assert.deepEqual(ranOut(closed[2]), ['pork', 'cookies']);
  assert.ok(closed.some((d) => d.lines.some((l) => l.out && l.out.left > 0 && !l.out.kept)));
});

test('demoPath accepts only an in-app path that is not the first screen', () => {
  assert.equal(demoPath('/history'), '/history');
  assert.equal(demoPath('/line?id=pork'), '/line?id=pork');
  for (const bad of ['/', '', 'menu', '//example.com', 'https://example.com', undefined, null, 7])
    assert.equal(demoPath(bad), null, String(bad));
});

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('frame.json colours come from the dark palette with at least 7:1 text contrast', () => {
  const frame = read('frame.json');
  assert.deepEqual(Object.keys(frame).sort(), ['accent', 'background', 'text']);
  for (const value of Object.values(frame)) assert.match(value, /^#[0-9A-F]{6}$/);
  assert.equal(frame.background, dark.ground);
  assert.equal(frame.text, dark.ink);
  assert.equal(frame.accent, dark.heat);
  assert.ok(contrast(frame.text, frame.background) >= 7);
});
