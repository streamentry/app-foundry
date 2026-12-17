import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyRoom, MAX_ROOMS, nextRoomName } from '../src/domain/index.ts';
import { room } from './helpers.mjs';

test('copy names run 2, 3, 4 and skip names already taken', () => {
  assert.equal(nextRoomName('Bedroom', ['Bedroom']), 'Bedroom 2');
  assert.equal(nextRoomName('Bedroom', ['Bedroom', 'Bedroom 2']), 'Bedroom 3');
  const taken = ['Bedroom', 'Bedroom 2', 'Bedroom 3'];
  assert.equal(nextRoomName('Bedroom', taken), 'Bedroom 4');
});

test('a numbered name is copied from its base', () => {
  assert.equal(nextRoomName('Bath 2', ['Bath 2']), 'Bath 3');
  assert.equal(nextRoomName('Bath 2', ['Bath 2', 'Bath 3']), 'Bath 4');
  assert.equal(nextRoomName('Bath 12', ['Bath 12']), 'Bath 2');
});

test('name matching ignores case and surrounding spaces', () => {
  assert.equal(nextRoomName('Bath', ['bath 2', '  BATH  ']), 'Bath 3');
  assert.equal(nextRoomName('  Hall  ', [' hall 2 ']), 'Hall 3');
});

test('a long name is shortened so the copy name still fits', () => {
  const long = 'A'.repeat(80);
  const copy = nextRoomName(long, [long]);
  assert.equal(copy.length, 80);
  assert.ok(copy.endsWith(' 2'));
  const copyOfCopy = nextRoomName(long, [long, copy]);
  assert.equal(copyOfCopy.length, 80);
  assert.ok(copyOfCopy.endsWith(' 3'));
});

test('copy keeps measurements, surfaces, counts, trim and labor with new ids', () => {
  const original = room({
    trimLengthH: 3000,
    openings: [
      { id: 'o1', label: 'Door', count: 1, areaHundredths: 2100 },
      { id: 'o2', label: 'Window', count: 2, areaHundredths: 1500 },
    ],
  });
  const copy = copyRoom(original, 'r2', ['Living room'], 1);
  assert.equal(copy.id, 'r2');
  assert.equal(copy.name, 'Living room 2');
  assert.equal(copy.lengthH, original.lengthH);
  assert.equal(copy.widthH, original.widthH);
  assert.equal(copy.heightH, original.heightH);
  assert.deepEqual(copy.surfaces, original.surfaces);
  assert.equal(copy.trimLengthH, 3000);
  assert.equal(copy.doorCount, original.doorCount);
  assert.equal(copy.windowCount, original.windowCount);
  assert.equal(copy.laborMinutes, original.laborMinutes);
  assert.deepEqual(copy.openings, [
    { id: 'r2-o1', label: 'Door', count: 1, areaHundredths: 2100 },
    { id: 'r2-o2', label: 'Window', count: 2, areaHundredths: 1500 },
  ]);
  assert.deepEqual(original.openings.map((o) => o.id), ['o1', 'o2']);
});

test('copy refuses once the quote holds the maximum number of rooms', () => {
  assert.throws(() => copyRoom(room(), 'r2', [], MAX_ROOMS), RangeError, `A quote holds at most ${MAX_ROOMS} rooms`);
  assert.equal(copyRoom(room(), 'r2', [], MAX_ROOMS - 1).id, 'r2');
});
