import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hintAnnouncement, savedAnnouncement } from '../src/domain/announce.ts';

const other = { id: 'r1', date: '2026-11-20', tenths: 12345, reset: false, source: 'reading' };
const since = { kind: 'since', deltaTenths: 10, other };
const below = { kind: 'below-earlier', other };
const above = { kind: 'above-later', other };
const warning = below;

test('saved announcements name the record, and edits say changes saved', () => {
  assert.equal(savedAnnouncement('service', false), 'Service logged.');
  assert.equal(savedAnnouncement('reading', false), 'Meter reading saved.');
  assert.equal(savedAnnouncement('equipment', false), 'Equipment date saved.');
  assert.equal(savedAnnouncement('item', false), 'Service item saved.');
  assert.equal(savedAnnouncement('vessel', false), 'Vessel saved.');
  for (const thing of ['service', 'reading', 'equipment', 'item', 'vessel']) {
    assert.equal(savedAnnouncement(thing, true), 'Changes saved.');
  }
});

test('a meter hint is spoken only when it first becomes a warning', () => {
  assert.equal(hintAnnouncement(null, null), null);
  assert.equal(hintAnnouncement(null, since), null);
  assert.equal(hintAnnouncement(since, below), 'Lower than 1,234.5 h on 2026-11-20. Saving asks if the meter was reset.');
  assert.equal(hintAnnouncement(below, below), null);
  assert.equal(hintAnnouncement(below, above), 'Higher than 1,234.5 h on 2026-11-20, a later reading.');
  assert.equal(hintAnnouncement(warning, null), null);
  assert.equal(hintAnnouncement(null, warning) !== null, true);
});
