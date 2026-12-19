import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roomSavedAnnouncement } from '../src/domain/index.ts';

test('announces the saved room, its paintable area and quote total', () => {
  assert.equal(
    roomSavedAnnouncement('Living room', '301.00 ft²', '$1,234.56'),
    'Living room saved. 301.00 ft² paintable. Quote total $1,234.56.',
  );
});

test('a blank or spaces-only name is announced as Room', () => {
  assert.equal(roomSavedAnnouncement('', '10.00 ft²', '$1.00'), 'Room saved. 10.00 ft² paintable. Quote total $1.00.');
  assert.equal(roomSavedAnnouncement('   ', '10.00 ft²', '$1.00'), 'Room saved. 10.00 ft² paintable. Quote total $1.00.');
});

test('the room name is trimmed', () => {
  assert.equal(roomSavedAnnouncement('  Bath  ', '5 m²', '€2'), 'Bath saved. 5 m² paintable. Quote total €2.');
});
