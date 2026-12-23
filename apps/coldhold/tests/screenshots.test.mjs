import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createTranslator } from '@foundry/i18n/core';
import { buildDemoRecords } from '../src/demo/records.ts';
import { seedDemoIfEmpty } from '../src/demo/seed.ts';
import { boardStatus, buildBoard, countStatuses } from '../src/domain/board.ts';
import { makeItem, makeTick } from '../src/domain/checklist.ts';
import { tEn } from '../src/domain/messages.ts';
import { prefillRecord } from '../src/domain/prefill.ts';
import { buildReading, classify, isOut, makeReading } from '../src/domain/readings.ts';
import { recheckIndex } from '../src/domain/log.ts';
import { makeUnit } from '../src/domain/units.ts';
import { en } from '../src/i18n/en.ts';
import { LANGUAGE_TAGS } from '../src/i18n/languages.ts';
import { DARK } from '../src/ui/palette.ts';

const NOW = new Date(2026, 11, 14, 14, 0);
const fr = JSON.parse(readFileSync(new URL('../src/i18n/locales/fr.json', import.meta.url), 'utf8'));
const read = (name) => JSON.parse(readFileSync(new URL(`../store/${name}`, import.meta.url), 'utf8'));
const listings = readdirSync(new URL('../store/listing/', import.meta.url)).map((f) => f.replace('.json', ''));
/** The app language a store listing is written in: "de-DE" is de, "no" is nb. */
const languageOf = (listing) => LANGUAGE_TAGS.find((t) => t === listing) ?? LANGUAGE_TAGS.find((t) => t === (listing === 'no' ? 'nb' : listing.split('-')[0]));

function fakeRepo(initialUnits = []) {
  const units = [...initialUnits];
  const calls = { readings: [], items: [], ticks: [], prefs: {} };
  return {
    units, calls,
    listUnits: async () => [...units],
    saveUnits: async (list) => { for (const u of list) { makeUnit(u); units.push(u); } },
    saveReading: async (r) => {
      makeReading(r);
      assert.ok(units.some((u) => u.id === r.unitId), 'reading points at an existing unit');
      if (r.recheckOf) assert.ok(calls.readings.some((x) => x.id === r.recheckOf), 'recheck saved after its origin');
      calls.readings.push(r);
    },
    saveItems: async (list) => { for (const i of list) makeItem(i); calls.items.push(...list); },
    saveTick: async (t) => { makeTick(t); assert.ok(calls.items.some((i) => i.id === t.itemId)); calls.ticks.push(t); },
    setPreference: async (k, v) => { calls.prefs[k] = v; },
  };
}

test('demo records: four units, valid readings, one out-of-range with a recheck, one still open', () => {
  const { units, readings, items, ticks } = buildDemoRecords(tEn, NOW);
  assert.deepEqual(units.map((u) => u.id), ['demo-unit-1', 'demo-unit-2', 'demo-unit-3', 'demo-unit-4']);
  assert.equal(new Set(readings.map((r) => r.id)).size, readings.length);
  assert.ok(readings.every((r) => r.id.startsWith('demo-rd-') && r.takenAt <= NOW.getTime()));
  const rechecks = recheckIndex(readings);
  const outs = readings.filter((r) => isOut(r.status));
  assert.equal(outs.length, 2);
  assert.equal(outs.filter((r) => r.action && !rechecks.has(r.id)).length, 1, 'one out-of-range reading is still awaiting its recheck');
  assert.equal(items.length, 6);
  assert.equal(ticks.length, 3);
  assert.ok(ticks.every((t) => t.date === '2026-12-14'));
});

test('demo board shows every status: out, due and in range', () => {
  const { units, readings } = buildDemoRecords(tEn, NOW);
  const latest = new Map();
  for (const r of readings) if (!latest.has(r.unitId) || latest.get(r.unitId).takenAt < r.takenAt) latest.set(r.unitId, r);
  const board = buildBoard(units, latest, NOW.getTime());
  assert.deepEqual(countStatuses(board), { out: 1, due: 1, noLimits: 0, ok: 2 });
  assert.equal(boardStatus(units[0], latest.get('demo-unit-1'), NOW.getTime()), 'out');
});

test('demo text follows the language', () => {
  const french = createTranslator(en, fr, 'fr').t;
  const { units, readings } = buildDemoRecords(french, NOW);
  assert.equal(units[0].name, fr['demo.unit.walkin']);
  assert.notEqual(units[0].name, en['demo.unit.walkin']);
  assert.ok(readings.some((r) => r.action === fr['starter.action.thermostat']));
});

test('seed inserts everything into an empty database, schedules nothing, and leaves a used one alone', async () => {
  const empty = fakeRepo();
  assert.equal(await seedDemoIfEmpty(empty, tEn, NOW), true);
  assert.equal(empty.units.length, 4);
  assert.equal(empty.calls.readings.length, 84);
  assert.equal(empty.calls.items.length, 6);
  assert.equal(empty.calls.ticks.length, 3);
  assert.equal(empty.calls.prefs.initials, 'MR');
  const mine = makeUnit({ id: 'mine', name: 'Mine', kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 4 });
  const used = fakeRepo([mine]);
  assert.equal(await seedDemoIfEmpty(used, tEn, NOW), false);
  assert.equal(used.units.length, 1);
  assert.equal(used.calls.readings.length, 0);
});

test('route prefill converts °C to the display scale and ignores invalid values', () => {
  assert.deepEqual(prefillRecord({ c: '7.4', action: '1' }, 'C'), { text: '7.4', actionIndex: 1 });
  assert.deepEqual(prefillRecord({ c: '7.4' }, 'F'), { text: '45.3', actionIndex: null });
  const unit = makeUnit({ id: 'u', name: 'U', kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 2 });
  const fahrenheit = prefillRecord({ c: '7.4' }, 'F').text;
  assert.equal(classify(Math.round(Number(fahrenheit) * 10), null, 50), 'high', 'sanity: a Fahrenheit value above the limit');
  assert.ok(isOut(buildReading({ id: 'x', unit, tenths: 74, initials: 'ab', now: NOW.getTime(), action: 'Other' }).status));
  assert.deepEqual(prefillRecord({ c: '52.0', action: '3' }, 'C'), { text: '52.0', actionIndex: 3 });
  assert.deepEqual(prefillRecord({ c: ['6.0', '9'] }, 'C'), { text: '6.0', actionIndex: null });
  assert.deepEqual(prefillRecord({}, 'C'), { text: '', actionIndex: null });
  assert.deepEqual(prefillRecord({ c: 'abc', action: '12' }, 'C'), { text: '', actionIndex: null });
  assert.deepEqual(prefillRecord({ c: '500', action: '-1' }, 'C'), { text: '', actionIndex: null });
  assert.deepEqual(prefillRecord({ c: '1e3' }, 'C'), { text: '', actionIndex: null });
});

test('shots.json has a caption for every language with a store listing', () => {
  const shots = read('shots.json');
  const languages = new Set(listings.map(languageOf));
  assert.equal(listings.length, 50);
  assert.ok(!languages.has(undefined));
  assert.equal(new Set(shots.map((s) => s.name)).size, 6);
  assert.ok(shots.some((s) => s.appearance === 'dark'));
  for (const shot of shots) {
    assert.ok(shot.path.startsWith('/'), shot.name);
    assert.deepEqual(new Set(Object.keys(shot.caption)), languages, shot.name);
    for (const [lang, text] of Object.entries(shot.caption)) {
      assert.ok(text.trim() && [...text].length <= 40, `${shot.name} ${lang}: ${text}`);
      if (lang !== 'en') assert.notEqual(text, shot.caption.en, `${shot.name} ${lang} is still English`);
    }
  }
});

test('every demo route in shots.json points at a demo unit or a real screen', () => {
  const screens = new Set(['', 'log', 'checklist', 'record', 'units', 'settings', 'actions', 'history', 'report', 'reminders', 'language']);
  for (const shot of read('shots.json')) {
    const [path, query = ''] = shot.path.replace(/^\//, '').split('?');
    assert.ok(screens.has(path), `${shot.name}: ${path}`);
    const params = new URLSearchParams(query);
    for (const id of (params.get('round') ?? params.get('unitId') ?? 'demo-unit-1').split(',')) assert.match(id, /^demo-unit-[1-4]$/, shot.name);
  }
});

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test('frame.json colours come from the dark palette with at least 7:1 text contrast', () => {
  const frame = read('frame.json');
  assert.equal(frame.background, DARK.canvas);
  assert.equal(frame.text, DARK.ink);
  assert.equal(frame.accent, DARK.accent);
  assert.ok(contrast(frame.text, frame.background) >= 7);
});
