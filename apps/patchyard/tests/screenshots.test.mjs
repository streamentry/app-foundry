import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { demoPath } from '../src/core/demoPath.ts';
import { demoPlans } from '../src/demo.ts';
import { dark } from '../src/ui/palette.ts';

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../store/${name}`, import.meta.url), 'utf8'));
const source = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

/** Every screen file under app/, as path segments: `(group)` folders and `index` leave no segment. */
function screensIn(folder, above = []) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      const group = /^\(.*\)$/.test(entry.name);
      return screensIn(new URL(`${entry.name}/`, folder), group ? above : [...above, entry.name]);
    }
    const name = entry.name.replace(/\.(tsx|ts|jsx|js)$/, '');
    if (name === entry.name || /^[_+]/.test(name)) return [];
    return [name === 'index' ? above : [...above, name]];
  });
}
const SCREENS = screensIn(new URL('../app/', import.meta.url));

/** The screen a path opens and its parameters, from `[id]` segments and the query. A fixed segment wins. */
function open(path) {
  const [route, query = ''] = path.split('?');
  const parts = route.split('/').filter(Boolean);
  const fits = (screen) =>
    screen.length === parts.length && screen.every((s, i) => s === parts[i] || /^\[\w+\]$/.test(s));
  const fixed = (screen) => screen.filter((s) => !s.startsWith('[')).length;
  const screen = SCREENS.filter(fits).sort((a, b) => fixed(b) - fixed(a))[0];
  if (!screen) return null;
  const params = [...new URLSearchParams(query)];
  screen.forEach((s, i) => {
    if (s.startsWith('[')) params.push([s.slice(1, -1), parts[i]]);
  });
  return { screen: screen.join('/'), params };
}

const PLAN_IDS = new Set(demoPlans(Date.now()).map((p) => p.id));
/** The parameters each screen reads (useLocalSearchParams) and the sample records they may name. */
const PARAMS = { 'plan/[id]': { id: PLAN_IDS }, edit: { id: PLAN_IDS } };
/** Screens that are of no use without their parameter. */
const NEEDED = { 'plan/[id]': ['id'] };

test('the screens are read from app/', () => {
  const names = SCREENS.map((s) => s.join('/'));
  assert.ok(names.includes(''));
  assert.ok(names.includes('plan/[id]'));
  assert.ok(!names.some((n) => n.includes('_layout')));
  assert.equal(open('/nowhere'), null);
  assert.deepEqual(open('/plan/x?y=1'), {
    screen: 'plan/[id]',
    params: [
      ['y', '1'],
      ['id', 'x'],
    ],
  });
});

test('shots.json: names, appearance and captions', () => {
  const shots = read('shots.json');
  assert.ok(shots.length === 5 || shots.length === 6);
  assert.equal(new Set(shots.map((s) => s.name)).size, shots.length);
  assert.ok(shots.some((s) => s.appearance === 'dark'));
  shots.forEach((shot, i) => {
    assert.match(shot.name, new RegExp(`^0${i + 1}-[a-z][a-z0-9-]*$`));
    assert.ok(['light', 'dark'].includes(shot.appearance), shot.name);
    assert.ok(Number.isInteger(shot.waitMs) && shot.waitMs >= 1000, shot.name);
    assert.deepEqual(Object.keys(shot.caption), ['en'], shot.name);
    const text = shot.caption.en;
    assert.equal(typeof text, 'string', shot.name);
    assert.ok(text.trim() === text && text !== '', shot.name);
    assert.ok([...text].length <= 40, `${shot.name}: ${text}`);
  });
});

test('every shot opens a real screen with ids from the sample plans', () => {
  const paths = read('shots.json').map((s) => s.path);
  assert.equal(new Set(paths).size, paths.length, 'no screen twice');
  for (const shot of read('shots.json')) {
    assert.ok(shot.path.startsWith('/') && !shot.path.startsWith('//'), shot.name);
    const opened = open(shot.path);
    assert.ok(opened, `${shot.name}: no screen at ${shot.path}`);
    const known = PARAMS[opened.screen] ?? {};
    for (const [key, value] of opened.params) {
      assert.ok(known[key], `${shot.name}: ${opened.screen} reads no "${key}"`);
      assert.ok(known[key].has(value), `${shot.name}: no sample record "${value}"`);
    }
    for (const key of NEEDED[opened.screen] ?? [])
      assert.ok(
        opened.params.some(([k]) => k === key),
        `${shot.name}: "${key}" is missing`,
      );
  }
});

test('the demo route is followed in a screenshot build on iOS only', () => {
  assert.equal(demoPath('1', 'ios', '/plan/demo-1'), '/plan/demo-1');
  assert.equal(demoPath(undefined, 'ios', '/plan/demo-1'), null, 'store build');
  assert.equal(demoPath('', 'ios', '/plan/demo-1'), null);
  assert.equal(demoPath('0', 'ios', '/plan/demo-1'), null);
  assert.equal(demoPath('1', 'android', '/plan/demo-1'), null);
  assert.equal(demoPath('1', 'ios', '/'), null, 'the first screen is already open');
  assert.equal(demoPath('1', 'ios', undefined), null);
  assert.equal(demoPath('1', 'ios', 7), null);
  assert.equal(demoPath('1', 'ios', 'plan/demo-1'), null);
  assert.equal(demoPath('1', 'ios', '//elsewhere.example/x'), null);
  assert.equal(demoPath('1', 'ios', 'https://elsewhere.example'), null);
  for (const shot of read('shots.json'))
    assert.equal(demoPath('1', 'ios', shot.path), shot.path === '/' ? null : shot.path);
});

test('the root layout calls the hook, and the hook reads the build variable itself', () => {
  assert.match(source('app/_layout.tsx'), /^\s*useDemoRoute\(\);$/m);
  const hook = source('src/demoRoute.ts');
  assert.match(hook, /demoPath\(process\.env\.EXPO_PUBLIC_DEMO_SEED, Platform\.OS, /);
  assert.match(hook, /Settings\.get\('DemoRoute'\)/);
});

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('frame.json takes its colors from the dark palette, with 7:1 for the caption', () => {
  const frame = read('frame.json');
  assert.deepEqual(Object.keys(frame).sort(), ['accent', 'background', 'text']);
  for (const hex of Object.values(frame)) assert.match(hex, /^#[0-9A-F]{6}$/);
  assert.equal(frame.background, dark.ground);
  assert.equal(frame.text, dark.ink);
  assert.equal(frame.accent, dark.marker);
  assert.ok(ratio(frame.text, frame.background) >= 7);
});
