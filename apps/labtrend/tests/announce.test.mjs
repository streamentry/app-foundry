import test from 'node:test';
import assert from 'node:assert/strict';
import { savedAnnouncement } from '../src/domain/announce.ts';

test('savedAnnouncement: name, value with unit, and date', () => {
  assert.equal(savedAnnouncement('HbA1c', '5.7', '%', '3 Mar 2026'), 'HbA1c 5.7 % saved for 3 Mar 2026');
});

test('savedAnnouncement: an empty unit is left out with no double space', () => {
  assert.equal(savedAnnouncement('TSH', '2.1', '', '3 Mar 2026'), 'TSH 2.1 saved for 3 Mar 2026');
  assert.equal(savedAnnouncement('TSH', '2.1', '   ', '3 Mar 2026'), 'TSH 2.1 saved for 3 Mar 2026');
});

test('savedAnnouncement: surrounding whitespace in every part is trimmed', () => {
  assert.equal(savedAnnouncement('  HbA1c ', ' 5.7', ' % ', ' 3 Mar 2026  '), 'HbA1c 5.7 % saved for 3 Mar 2026');
  assert.doesNotMatch(savedAnnouncement(' LDL ', '110', ' ', '1 Jan 2026'), /\s{2}/);
});
