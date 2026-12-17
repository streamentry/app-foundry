import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROOM_CHECK_TEXT, roomChecks } from '../src/domain/index.ts';
import { off, room } from './helpers.mjs';

const allOff = { walls: off, ceiling: off, trim: off, doors: off, windows: off };

test('a fine room raises no checks', () => {
  assert.deepEqual(roomChecks(room(), false), []);
});

test('openings at or above the gross wall area flag openingsCoverWalls', () => {
  // Gross walls 352 ft2; openings 352 ft2 exactly.
  const exact = room({ openings: [{ id: 'big', label: 'Glass', count: 1, areaHundredths: 35_200 }] });
  assert.deepEqual(roomChecks(exact, false), ['openingsCoverWalls']);
  const over = room({ openings: [{ id: 'big', label: 'Glass', count: 2, areaHundredths: 20_000 }] });
  assert.deepEqual(roomChecks(over, false), ['openingsCoverWalls']);
});

test('openings just under the gross wall area do not flag', () => {
  const under = room({ openings: [{ id: 'big', label: 'Glass', count: 1, areaHundredths: 35_199 }] });
  assert.deepEqual(roomChecks(under, false), []);
});

test('walls switched off ignore large openings', () => {
  const big = room({
    surfaces: { ...room().surfaces, walls: off },
    openings: [{ id: 'big', label: 'Glass', count: 1, areaHundredths: 99_999 }],
  });
  assert.deepEqual(roomChecks(big, false), []);
});

test('all surfaces off in area mode flags nothingPriced', () => {
  assert.deepEqual(roomChecks(room({ surfaces: allOff }), false), ['nothingPriced']);
});

test('all surfaces off in labor mode raises no check', () => {
  assert.deepEqual(roomChecks(room({ surfaces: allOff }), true), []);
});

test('one surface on clears nothingPriced', () => {
  const trimOnly = room({ surfaces: { ...allOff, trim: { on: true, coats: 1 } } });
  assert.deepEqual(roomChecks(trimOnly, false), []);
});

test('both checks at once come in order', () => {
  const both = room({
    surfaces: { ...allOff, walls: { on: true, coats: 2 } },
    openings: [{ id: 'big', label: 'Glass', count: 1, areaHundredths: 35_200 }],
  });
  assert.deepEqual(roomChecks(both, false), ['openingsCoverWalls']);
  const allOffWithBigOpenings = room({
    surfaces: allOff,
    openings: [{ id: 'big', label: 'Glass', count: 1, areaHundredths: 35_200 }],
  });
  assert.deepEqual(roomChecks(allOffWithBigOpenings, false), ['nothingPriced']);
});

test('check text is fixed copy', () => {
  assert.equal(ROOM_CHECK_TEXT.openingsCoverWalls, 'Openings cover all the wall area. Walls price at zero.');
  assert.equal(ROOM_CHECK_TEXT.nothingPriced, 'No surfaces are on. This room prices at zero.');
});

test('surfaceChecks works from live figures before the room is named', async () => {
  const { previewRoom, emptyRoomFields, surfaceChecks } = await import('../src/domain/index.ts');
  const f = { ...emptyRoomFields('k', '', 1), length: '10', width: '10', height: '8', openings: [{ key: 'o', label: '', count: '1', area: '400' }] };
  const live = previewRoom(f);
  assert.ok(live);
  assert.deepEqual(surfaceChecks(f.surfaces, live, false), ['openingsCoverWalls']);
});
