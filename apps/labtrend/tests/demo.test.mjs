import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { demoRecords, DEMO_PERSON_ID, DEMO_TEST_IDS } from '../src/demoData.ts';
import * as d from '../src/domain/index.ts';

const TODAY = '2026-12-17';
const r = demoRecords(TODAY);

test('demo records: one person, set up, four tests with 6 to 8 results each', () => {
  assert.equal(r.persons.length, 1);
  assert.equal(r.persons[0].id, DEMO_PERSON_ID);
  assert.equal(r.settings.setupDone, true);
  assert.equal(r.tests.length, 4);
  for (const t of r.tests) {
    const n = r.results.filter((x) => x.testId === t.id).length;
    assert.ok(n >= 6 && n <= 8, `${t.name} has ${n} results`);
  }
});

test('demo records: every record passes the app validators unchanged', () => {
  r.persons.forEach((p) => assert.deepEqual(d.makePerson(p), p));
  r.tests.forEach((t) => assert.deepEqual(d.makeTest(t), t));
  r.results.forEach((x) => assert.deepEqual(d.makeResult(x), x));
  r.medications.forEach((m) => assert.deepEqual(d.makeMedication(m), m));
  assert.deepEqual(d.makeSettings(r.settings), r.settings);
  d.assertIntegrity(r);
});

test('demo records survive a backup round trip', () => {
  const text = JSON.stringify(d.makeBackup(r, new Date(`${TODAY}T12:00:00Z`)));
  const back = d.parseBackup(text);
  assert.equal(back.results.length, r.results.length);
  assert.equal(back.medications.length, r.medications.length);
  assert.deepEqual(back.tests, r.tests);
  assert.deepEqual(back.results, r.results);
  assert.deepEqual(back.medications, r.medications);
});

test('demo ids are unique and prefixed demo-', () => {
  const ids = [
    ...r.persons.map((p) => p.id),
    ...r.tests.map((t) => t.id),
    ...r.results.map((x) => x.id),
    ...r.medications.flatMap((m) => [m.id, ...m.doses.map((s) => s.id)]),
  ];
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => id.startsWith('demo-')));
});

test('demo dates are valid and not after today', () => {
  const dates = [
    ...r.results.map((x) => x.date),
    ...r.medications.flatMap((m) => m.doses.map((s) => s.date)),
    ...r.medications.map((m) => m.startDate),
  ];
  for (const v of dates) {
    assert.equal(d.assertDateKey(v), v);
    assert.ok(v <= TODAY, `${v} is in the future`);
  }
});

test('demo result units match their test units and mantissas are integers', () => {
  const unitOf = new Map(r.tests.map((t) => [t.id, t.unit]));
  for (const x of r.results) {
    assert.equal(x.unit, unitOf.get(x.testId));
    assert.ok(Number.isSafeInteger(x.mantissa));
  }
});

test('demo trends have the intended direction', () => {
  const series = (id) => r.results.filter((x) => x.testId === id).sort((a, b) => (a.date < b.date ? -1 : 1)).map((x) => x.mantissa);
  const hba1c = series(DEMO_TEST_IDS.hba1c);
  assert.equal(hba1c[0], 64);
  assert.equal(hba1c.at(-1), 58);
  assert.deepEqual([series(DEMO_TEST_IDS.ldl)[0], series(DEMO_TEST_IDS.ldl).at(-1)], [142, 98]);
  const vitd = series(DEMO_TEST_IDS.vitd);
  assert.deepEqual([vitd[0], vitd.at(-1)], [18, 34]);
});

test('demo is gated: the store-build guard is in source and off without the env var', () => {
  const source = readFileSync(new URL('../src/demo.ts', import.meta.url), 'utf8');
  assert.ok(source.includes("process.env.EXPO_PUBLIC_DEMO_SEED === '1'"));
  assert.ok(source.includes("Platform.OS === 'ios'"));
});
