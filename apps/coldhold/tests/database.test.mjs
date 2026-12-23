import assert from 'node:assert/strict';
import { test } from 'node:test';
import { device } from './support/device.mjs';

const DAY = 86_400_000;
const NOW = Date.now();

/** The tables as ColdHold 1.0.0 created them, with the data of a kitchen in the US that has used it for a while. */
const SHIPPED_1_0_0 = `
  CREATE TABLE units (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('cold', 'hot')),
    min_tenths INTEGER, max_tenths INTEGER, interval_hours INTEGER NOT NULL CHECK (interval_hours BETWEEN 1 AND 24),
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
  CREATE TABLE readings (id TEXT PRIMARY KEY NOT NULL, unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    taken_at INTEGER NOT NULL, tenths INTEGER NOT NULL, initials TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('ok', 'low', 'high')), band_min INTEGER, band_max INTEGER,
    action TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
    recheck_of TEXT REFERENCES readings(id) ON DELETE CASCADE, CHECK (status = 'ok' OR action <> ''));
  CREATE INDEX readings_by_unit ON readings(unit_id, taken_at);
  CREATE INDEX readings_by_time ON readings(taken_at);
  CREATE TABLE actions (id TEXT PRIMARY KEY NOT NULL, label TEXT NOT NULL, position INTEGER NOT NULL);
  CREATE TABLE checklist_items (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL,
    phase TEXT NOT NULL CHECK (phase IN ('opening', 'closing')), position INTEGER NOT NULL);
  CREATE TABLE checklist_ticks (id TEXT PRIMARY KEY NOT NULL, item_id TEXT NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
    date TEXT NOT NULL, done_at INTEGER NOT NULL, initials TEXT NOT NULL, UNIQUE (item_id, date));
  CREATE TABLE preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  INSERT INTO units VALUES ('walkin', 'Walk-in', 'cold', NULL, 44, 4, 1, 1), ('soup', 'Soup', 'hot', 572, NULL, 2, 2, 2), ('new', 'New', 'cold', NULL, 47, 4, 3, 3);
  INSERT INTO actions VALUES ('a0', 'Threw it away', 0);
  INSERT INTO checklist_items VALUES ('i0', 'Check sinks', 'opening', 0);
  INSERT INTO checklist_ticks VALUES ('t0', 'i0', '2026-12-01', ${NOW - DAY}, 'MR');
  INSERT INTO preferences VALUES ('actions-seeded', 'true'), ('scale', 'F'), ('initials', 'MR');
  PRAGMA user_version = 1;`;

const rows = (sql, ...params) => device.db.prepare(sql).all(...params).map((r) => ({ ...r }));
const YEAR = 26_000;

function installOldVersion() {
  device.db.exec(SHIPPED_1_0_0);
  const add = device.db.prepare("INSERT INTO readings VALUES (?, ?, ?, ?, 'MR', ?, ?, ?, ?, '', ?)");
  device.db.exec('BEGIN');
  for (let i = 0; i < YEAR; i += 1) {
    const cold = i % 2 === 0;
    const out = i % 100 === 0;
    add.run(`r${i}`, cold ? 'walkin' : 'soup', NOW - DAY - (YEAR - i) * 20 * 60_000, cold ? (out ? 90 : 30) : 600, out ? 'high' : 'ok', cold ? null : 572, cold ? 44 : null, out ? 'Moved food' : '', i % 100 === 2 ? `r${i - 2}` : null);
  }
  device.db.exec('COMMIT');
}

installOldVersion();
const before = rows('SELECT * FROM readings ORDER BY id');
const repo = await import('../src/data/repository.ts');
const { makeBackup, parseBackup } = await import('../src/domain/backup.ts');
const { formatTemp } = await import('../src/domain/temperature.ts');

const plan = (sql, ...params) => rows(`EXPLAIN QUERY PLAN ${sql}`, ...params).map((r) => r.detail).join('\n');
const timed = async (task) => { const start = performance.now(); const value = await task(); return { value, ms: performance.now() - start }; };
/** Far above what an index needs and far below what a scan per row takes, so a slow machine does not fail this. */
const QUICK_MS = 1_500;

test('an update from 1.0.0 keeps every record and gives °F limits their exact value back', async () => {
  const units = await repo.listUnits();
  assert.deepEqual(units.map((u) => [u.name, formatTemp(u.minTenths ?? u.maxTenths, 'F')]), [['Walk-in', '40.0°F'], ['Soup', '135.0°F'], ['New', '40.5°F']]);
  assert.deepEqual(rows('SELECT * FROM readings ORDER BY id'), before);
  assert.deepEqual((await repo.listActions()).map((a) => a.label), ['Threw it away']);
  assert.equal((await repo.ticksBetween('2026-12-01', '2026-12-01')).length, 1);
  assert.equal(await repo.getPreference('initials'), 'MR');
  assert.equal(rows('PRAGMA user_version')[0].user_version, 2);
});

test('the last reading of each unit is found at once in a year of readings and ignores a clock that ran ahead', async () => {
  device.db.prepare("INSERT INTO readings VALUES ('future', 'walkin', ?, 30, 'MR', 'ok', NULL, 44, '', '', NULL)").run(NOW + 30 * DAY);
  const { value, ms } = await timed(() => repo.latestReadings(NOW));
  assert.deepEqual([...value].map(([unit, r]) => [unit, r.id]).sort(), [['soup', `r${YEAR - 1}`], ['walkin', `r${YEAR - 2}`]]);
  assert.ok(ms < QUICK_MS, `${ms} ms`);
  device.db.exec("DELETE FROM readings WHERE id <> 'future' AND unit_id = 'nobody'");
  assert.equal((await repo.latestReadings(NOW - 1_000 * DAY)).get('walkin').id, 'future', 'with nothing older, the newest counts');
  device.db.exec("UPDATE readings SET tenths = 90, status = 'high', action = 'Moved food' WHERE id = 'future'");
  assert.equal((await repo.latestReadings(NOW)).get('walkin').id, 'future', 'a problem nobody rechecked is never hidden');
  device.db.prepare("INSERT INTO readings VALUES ('again', 'walkin', ?, 30, 'MR', 'ok', NULL, 44, '', '', 'future')").run(NOW);
  const checked = await timed(() => repo.latestReadings(NOW));
  assert.equal(checked.value.get('walkin').id, 'again', 'its recheck closes it');
  assert.ok(checked.ms < QUICK_MS, `${checked.ms} ms`);
  device.db.exec("DELETE FROM readings WHERE id = 'again'");
  device.db.exec("DELETE FROM readings WHERE id = 'future'");
});

test('readings linked across the edge of a range are found', async () => {
  const at = (id) => rows('SELECT taken_at FROM readings WHERE id = ?', id)[0].taken_at;
  const [out, recheck] = [at('r500'), at('r502')];
  assert.deepEqual((await repo.linkedReadings(out, recheck)).map((r) => r.id), ['r502']);
  assert.deepEqual((await repo.linkedReadings(recheck, recheck + 1)).map((r) => r.id), ['r500']);
  assert.deepEqual(await repo.linkedReadings(out, recheck + 1), []);
});

test('°F precision survives being saved and read', async () => {
  const [unit] = await repo.listUnits();
  await repo.saveUnit({ ...unit, maxTenths: 45 });
  await repo.saveUnit({ ...unit, maxTenths: 44.4 });
  assert.equal((await repo.listUnits())[0].maxTenths, 44.4);
});

test('backup, delete all and restore bring back every record', async () => {
  const data = await repo.loadCollections();
  const file = JSON.stringify(makeBackup(data, new Date(NOW)));
  const cleared = await timed(() => repo.deleteAllData());
  assert.deepEqual([rows('SELECT * FROM readings').length, (await repo.listUnits()).length, (await repo.listItems()).length], [0, 0, 0]);
  assert.ok((await repo.listActions()).length > 1, 'the starter actions are back');
  assert.equal(await repo.getPreference('initials'), null);
  assert.ok(cleared.ms < QUICK_MS, `delete all took ${cleared.ms} ms`);
  await repo.replaceAll(parseBackup(file));
  assert.deepEqual(await repo.loadCollections(), data);
});

test('a restore that fails half way changes nothing', async () => {
  const data = await repo.loadCollections();
  const backup = parseBackup(JSON.stringify(makeBackup(data, new Date(NOW))));
  await assert.rejects(repo.replaceAll({ ...backup, ticks: [...backup.ticks, { ...backup.ticks[0], id: 'twice' }] }));
  assert.deepEqual(await repo.loadCollections(), data);
});

test('a backup made by 1.0.0 gets its °F limits repaired, a new one is taken as it is', async () => {
  const data = await repo.loadCollections();
  const old = { ...data, units: data.units.map((u) => ({ ...u, maxTenths: u.maxTenths === null ? null : Math.round(u.maxTenths) })) };
  await repo.setPreference('scale', 'C');
  await repo.replaceAll({ ...parseBackup(JSON.stringify({ ...makeBackup(old, new Date(NOW)), version: 1 })) });
  assert.equal((await repo.listUnits())[0].maxTenths, 44.4);
  await repo.replaceAll(parseBackup(JSON.stringify(makeBackup(old, new Date(NOW)))));
  assert.equal((await repo.listUnits())[0].maxTenths, 44, '4.4 °C typed in °C stays 4.4 °C');
});

test('deleting a unit takes its readings with it, quickly, and leaves the others', async () => {
  const { ms } = await timed(() => repo.deleteUnit('walkin'));
  assert.deepEqual(rows('SELECT DISTINCT unit_id FROM readings'), [{ unit_id: 'soup' }]);
  assert.ok(ms < QUICK_MS, `${ms} ms`);
  assert.match(plan('DELETE FROM readings WHERE recheck_of = ?', 'r1'), /readings_by_recheck/);
});
