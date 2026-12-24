import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backupText, parseBackup } from '../src/domain/backup.ts';
import { DEFAULT_SETTINGS, parseSettings } from '../src/domain/settings.ts';
import { prepText, toCSV } from '../src/domain/share.ts';
import { editPlan, setDone, setHave, startPlan } from '../src/domain/truck.ts';
import { item, serve, truckOf } from './kit.mjs';

const full = () => {
  const t = serve(truckOf(item('a', { name: '=Rice' }), item('b', { unit: 'tray' })), '2026-06-01', { outs: { a: { soldAt: 780 }, b: { left: 1000, kept: true } } });
  return setHave(startPlan(t, { id: 'p', date: '2026-06-02', pitchId: 'market', expected: 200, start: 660, end: 900 }, 0), 'p', 'a', 1000, 0);
};
const edit = (change) => { const f = JSON.parse(backupText(full(), new Date(0))); change(f, f.truck); return JSON.stringify(f); };

test('a backup restores exactly what was saved', () => {
  assert.deepEqual(parseBackup(backupText(full(), new Date(0))), full());
});
test('a damaged or foreign backup is refused whole', () => {
  const bad = {
    app: (f) => { f.app = 'pricerung'; }, version: (f) => { f.version = 2; }, twice: (_, t) => { t.items.push(t.items[0]); }, unit: (_, t) => { t.items[0].unit = 'stone'; },
    batch: (_, t) => { t.items[0].batch = 0; }, half: (_, t) => { t.items[1].batch = 1500; }, date: (_, t) => { t.days[0].date = '2026-02-31'; }, hours: (_, t) => { t.pitches[0].end = t.pitches[0].start; },
    left: (_, t) => { t.days[0].lines[0].out.left = 99_000; }, unresolved: (_, t) => { t.days[0].lines[0].out = null; }, closedOpen: (_, t) => { t.days[1].lines[0].out = { left: 0, soldAt: null, kept: false, from: null }; },
    twoOpen: (_, t) => { t.days.push({ ...t.days[1], id: 'z' }); }, orphan: (_, t) => { t.items.shift(); }, customers: (_, t) => { t.days[0].actual = null; }, text: (_, t) => { t.items[0].name = 5; },
  };
  for (const [name, change] of Object.entries(bad)) assert.throws(() => parseBackup(edit(change)), RangeError, name);
  for (const raw of ['', '[]', 'null', '{', '{"app":"hatchpar","version":1}']) assert.throws(() => parseBackup(raw), RangeError, raw);
});
test('CSV has the finished day, the estimate, and no live formula', () => {
  const rows = toCSV(full()).trim().split('\r\n');
  assert.equal(rows.length, 3);
  assert.match(rows[1], /"'=Rice"/);
  assert.match(rows[1], /"13:00","10"$/);
  assert.match(rows[2], /"kept"/);
});
test('the shared list says what to make and what is on hand', () => {
  const text = prepText(full().days[1], '2026-06-01', true);
  assert.match(text, /^Prep for Canal Market, Tomorrow\n11:00 to 15:00, 200 customers expected/);
  assert.match(text, /\[ \] =Rice: 19 kg \(have 1 kg\)/);
});
test('the shared list says when a finished pan is no longer enough', () => {
  let t = setDone(full(), 'p', 'a', true);
  t = editPlan(t, 'p', { date: '2026-06-02', pitchId: 'market', expected: 400, start: 660, end: 900 }, 0);
  assert.match(prepText(t.days[1], '2026-06-01', true), /\[ \] =Rice: 19 kg made, 20 kg more needed/);
});
test('unreadable settings fall back one by one', () => {
  assert.deepEqual(parseSettings(null), DEFAULT_SETTINGS);
  for (const raw of ['x', '[]', 'null', '7']) assert.deepEqual(parseSettings(raw), DEFAULT_SETTINGS, raw);
  const s = parseSettings(JSON.stringify({ cushion: 20, nudges: { close: true, hour: 99 }, log: { history: [{ kind: 'x' }, { kind: 'plan', at: 5, line: 99, about: 'd' }] } }));
  assert.deepEqual([s.cushion, s.nudges.close, s.nudges.hour, s.log.history], [20, true, 17, [{ kind: 'plan', at: 5, line: 0, about: 'd' }]]);
  assert.deepEqual(parseSettings(JSON.stringify(DEFAULT_SETTINGS)), DEFAULT_SETTINGS);
});
