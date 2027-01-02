import assert from 'node:assert/strict';
import { test } from 'node:test';
import { en } from '../src/i18n/locales/en.ts';
import { localizeError } from '../src/i18n/errors.ts';
import { describeCounts, describeDue, intervalText, monthlySummaries, STATUS_WORD, taskState, UNIT_TYPE_LABELS } from '../src/domain/index.ts';

/** Every plain string in the English table, with its path for error messages. */
function strings(value, path = 'en') {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') return [];
  return Object.entries(value).flatMap(([key, child]) => strings(child, `${path}.${key}`));
}

const TODAY = '2026-12-05';
const task = (lastDone, intervalMonths = 1) => ({ lastDone, intervalMonths });
const counts = (overrides = {}) => ({ overdue: 0, dueMonth: 0, ok: 0, noDate: 0, openFindings: 0, ...overrides });

test('every plain string in the English table is non-empty', () => {
  const found = strings(en);
  assert.ok(found.length > 100, 'expected the full table');
  for (const [path, value] of found) {
    assert.ok(value.trim().length > 0, `${path} is empty`);
  }
});

test('phrase functions return clean sentences for realistic values', () => {
  const samples = [
    en.describeDue(taskState(task('2026-10-15'), TODAY)),
    en.describeDue(taskState(task(null), TODAY)),
    en.describeCounts(counts({ overdue: 2, dueMonth: 1, openFindings: 1 }), 3),
    en.describeCounts(counts(), 0),
    en.intervalText(1), en.intervalText(24), en.intervalText(60),
    en.unitSpoken('Car 1', 'Traction', ['Annual test, overdue', 'Monthly maintenance visit, okay']),
    en.unitSpoken('Car 2', 'MRL', []),
    en.taskSpoken('Annual test', 'overdue'),
    en.summaryTitle('December'),
    en.summaryBody(2, 1, 'December'),
    en.common.fieldValue('Last done', 'not set'),
    en.common.clearField('Last done'),
    en.unit.taskRow('Annual test', 'Every year', '2026-01-02', 'Due 2027-01-02, in 28 days', 'Okay'),
    en.visit.visitSpoken('2026-12-01', 'Car 1', true, '', 'Parts'),
    en.finding.findingSpoken('Car 1', 'Door sticks', 'open, high', '2026-12-01'),
    en.settings.backupSummary({ buildings: 1, units: 2, tasks: 3, visits: 0, findings: 1 }),
    en.errorMessages.fieldTooLong('Address', 500),
    en.tasks.addTasksLabel(0), en.tasks.addTasksLabel(1), en.tasks.addTasksLabel(3),
  ];
  for (const out of samples) {
    assert.equal(typeof out, 'string');
    assert.ok(out.trim().length > 0, 'empty sentence');
    for (const bad of ['undefined', 'NaN', '[object']) {
      assert.ok(!out.includes(bad), `"${out}" contains ${bad}`);
    }
  }
});

test('known domain messages round-trip unchanged in English', () => {
  const known = [
    'Missing id', 'Unknown unit type', 'Unknown priority', 'Too many tasks in one visit',
    'A task is listed twice in one visit', 'Enter the interval as whole months, like 1, 12 or 60',
    'Describe how the finding was resolved before closing it', 'A finding cannot close before it was opened',
    'Only a closed finding can have a resolution', 'This finding is already closed',
    'Dates must look like 2026-12-04', 'That date does not exist',
    'This file is not a HoistLog backup', 'This backup was made by a newer version of HoistLog',
    'This backup version is not supported', 'Backup is too large', 'Backup is incomplete',
    'Backup has units for a missing building', 'Backup has tasks for a missing unit',
    'Backup has visits for a missing unit', 'Backup has visits linked to the wrong building',
    'Backup has a visit that lists a task from another unit', 'Backup has findings for a missing unit',
    'Backup has findings linked to the wrong building', 'Backup has a finding linked to the wrong visit',
    'File sharing is not available on this device.', 'That file is too large to be a HoistLog backup.',
    'Your records could not be opened.',
    'Interval must be a whole number of months from 1 to 120',
    'Building name is required', 'Task name is required', 'Finding is required',
    'Address must be 500 characters or fewer', 'Work notes must be 1000 characters or fewer',
    'Unit designation is not valid', 'Backup is not valid', 'Visit is not valid', 'Completed task is not valid',
    'Backup has duplicate templates', 'Backup has duplicate tasks', 'Backup has duplicate findings',
    'Backup field id is missing', 'Backup field name is not text', 'Backup field intervalMonths is not a number',
    'Backup field redTagged is not true or false',
  ];
  for (const message of known) {
    assert.equal(localizeError(message, en), message, `"${message}" changed in English`);
  }
});

test('unknown messages come back unchanged', () => {
  assert.equal(localizeError('ECONNRESET while reading the database', en), 'ECONNRESET while reading the database');
  assert.equal(localizeError('Something else entirely.', en), 'Something else entirely.');
});

test('the table describe helpers match the domain functions', () => {
  const samples = [task('2026-10-15'), task('2026-11-04'), task('2026-11-05'), task('2026-11-06'), task('2026-11-20'), task(null)];
  for (const sample of samples) {
    assert.equal(en.describeDue(taskState(sample, TODAY)), describeDue(taskState(sample, TODAY)));
  }
  const countSamples = [counts({ overdue: 2, dueMonth: 1, openFindings: 1 }), counts({ dueMonth: 1, openFindings: 1, noDate: 1 }), counts()];
  for (const c of countSamples) {
    assert.equal(en.describeCounts(c, 3), describeCounts(c, 3));
    assert.equal(en.describeCounts(c, 0), describeCounts(c, 0));
  }
  for (const months of [1, 3, 12, 24, 60]) {
    assert.equal(en.intervalText(months), intervalText(months));
  }
  for (const status of Object.keys(STATUS_WORD)) {
    assert.equal(en.status[status], STATUS_WORD[status]);
  }
  for (const type of Object.keys(UNIT_TYPE_LABELS)) {
    assert.equal(en.unitTypes[type], UNIT_TYPE_LABELS[type]);
  }
});

test('month and summary wording match the reminder text the domain produces', () => {
  assert.equal(en.monthName('2027-01-02'), 'January');
  assert.equal(en.monthName('2026-12-31'), 'December');
  const [summary] = monthlySummaries('2027-01-02', [], [], 1);
  assert.equal(summary.title, en.summaryTitle('February'));
  assert.equal(summary.body, en.summaryBody(0, 0, 'February'));
});

// ---- Every shipping language (the 34-locale table) ----
import { LOCALES, TABLE, pickLocale } from '../src/i18n/index.ts';
import { matchLocale, RTL_LOCALES } from '../src/i18n/pick.ts';
import { readFileSync } from 'node:fs';

const shape = (value) =>
  typeof value === 'object' && value !== null
    ? Object.fromEntries(Object.keys(value).sort().map((k) => [k, shape(value[k])]))
    : typeof value;

test('every app language has a complete table with the same keys as English, and there are more than 30', () => {
  assert.deepEqual(Object.keys(TABLE).sort(), [...LOCALES].sort());
  assert.ok(LOCALES.length > 30);
  const english = shape(en);
  for (const id of LOCALES) assert.deepEqual(shape(TABLE[id]), english, `${id} differs from the English shape`);
});

test('every language has non-empty strings and no English status words left behind', () => {
  for (const id of LOCALES) {
    for (const [path, value] of strings(TABLE[id], id)) assert.ok(value.trim().length > 0, `${path} is empty`);
    if (id === 'en') continue;
    assert.notEqual(TABLE[id].status.overdue, en.status.overdue, `${id}.status.overdue is English`);
  }
});

test('short status words fit the 88pt shaft cells in every language', () => {
  for (const id of LOCALES) {
    for (const [key, word] of Object.entries(TABLE[id].statusShort)) {
      assert.ok([...word].length <= 10, `${id}.statusShort.${key} "${word}" is longer than 10 characters`);
    }
  }
});

test('unit codes stay the same in every language', () => {
  for (const id of LOCALES) assert.deepEqual(TABLE[id].unitTypeCodes, en.unitTypeCodes, id);
});

test('due and count sentences keep their numbers and dates in every language', () => {
  const cases = [
    { status: 'overdue', nextDue: '2027-01-01', daysToDue: -3 },
    { status: 'dueMonth', nextDue: '2027-01-20', daysToDue: 18 },
    { status: 'dueMonth', nextDue: '2027-01-03', daysToDue: 1 },
  ];
  for (const id of LOCALES) {
    const s = TABLE[id];
    for (const state of cases) {
      const out = s.describeDue(state);
      assert.ok(out.includes(state.nextDue), `${id}.describeDue: ${out}`);
      for (const bad of ['undefined', 'NaN', '[object']) assert.ok(!out.includes(bad), `${id}.describeDue: ${out}`);
    }
    assert.ok(s.describeDue({ status: 'noDate', nextDue: null, daysToDue: null }).trim().length > 0, id);
    const counts = s.describeCounts({ overdue: 2, dueMonth: 5, ok: 1, noDate: 0, openFindings: 3 }, 4);
    for (const part of ['2', '5', '3']) assert.ok(counts.includes(part), `${id}.describeCounts: ${counts}`);
  }
});

test('known validation messages are translated in every language except English', () => {
  for (const id of LOCALES) {
    const out = localizeError('Building name is required', TABLE[id]);
    assert.ok(out.trim().length > 0, id);
    if (id !== 'en') assert.notEqual(out, 'Building name is required', `${id} left the message in English`);
  }
});

test('device languages map to the supported table, English otherwise', () => {
  assert.equal(pickLocale(['de-AT']), 'de');
  assert.equal(pickLocale(['zh-Hant-TW']), 'zh-Hant');
  assert.equal(pickLocale(['zh-CN']), 'zh-Hans');
  assert.equal(pickLocale(['pt-PT']), 'pt-PT');
  assert.equal(pickLocale(['pt']), 'pt-BR');
  assert.equal(pickLocale(['iw-IL']), 'he');
  assert.equal(pickLocale(['no']), 'nb');
  assert.equal(pickLocale(['xx', 'fr-CA']), 'fr');
  assert.equal(pickLocale(['xx']), 'en');
  assert.equal(matchLocale(''), null);
  assert.ok(RTL_LOCALES.has('ar') && RTL_LOCALES.has('he') && !RTL_LOCALES.has('en'));
});

test('iOS lists exactly the app languages', () => {
  const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  assert.deepEqual([...app.expo.ios.infoPlist.CFBundleLocalizations].sort(), [...LOCALES].sort());
});
