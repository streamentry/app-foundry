import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBackup, parseBackup } from '../src/domain/backup.ts';
import { boardStatus } from '../src/domain/board.ts';
import { makeTick } from '../src/domain/checklist.ts';
import { readingsToCSV } from '../src/domain/csv.ts';
import { buildTextSummary } from '../src/domain/log.ts';
import { tEn } from '../src/domain/messages.ts';
import { buildReading, classify } from '../src/domain/readings.ts';
import { clampFollowUp, planChecks } from '../src/domain/reminderPlan.ts';
import { buildReportHtml } from '../src/domain/report.ts';
import { REMINDERS_ON } from '../src/domain/reminderSettings.ts';
import { decodeQueue } from '../src/domain/round.ts';
import { backupScale, cToF, differenceIn, editedLimit, exactLimit, formatTemp, fToC, MAX_TENTHS_C, meanTenths, MIN_TENTHS_C, parseEntry, parseTempInput, toScale } from '../src/domain/temperature.ts';
import { drift } from '../src/domain/trend.ts';
import { applySuggestion, LIMIT_SUGGESTIONS, makeUnit } from '../src/domain/units.ts';

const HOUR = 3_600_000;
const at = (h, m = 0, day = 14) => new Date(2026, 11, day, h, m).getTime();
const unit = (id, over = {}) => makeUnit({ id, name: id, kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 4, ...over });
const reading = (id, u, takenAt, tenths, over = {}) => buildReading({ id, unit: u, tenths, initials: 'MR', now: takenAt, action: 'Moved food', ...over });

test('every temperature typed in °F is shown again exactly as typed', () => {
  for (let f = cToF(MIN_TENTHS_C); f <= cToF(MAX_TENTHS_C); f += 1) assert.equal(cToF(fToC(f)), f, `${f / 10} °F`);
  assert.equal(formatTemp(parseTempInput('40', 'F'), 'F'), '40.0°F');
  assert.equal(formatTemp(parseTempInput('40', 'F'), 'C'), '4.4°C');
  assert.equal(formatTemp(parseTempInput('0', 'F'), 'F'), '0.0°F');
});

test('0.1 °F outside a limit is outside, on it is inside', () => {
  for (let whole = -40; whole <= 200; whole += 1) {
    const limit = parseTempInput(String(whole), 'F');
    assert.equal(classify(fToC(whole * 10 + 1), null, limit), 'high', `${whole}.1 over ${whole}`);
    assert.equal(classify(fToC(whole * 10 - 1), limit, null), 'low', `${whole} less 0.1 under ${whole}`);
    assert.equal(classify(fToC(whole * 10), limit, limit), 'ok');
  }
  const hot = unit('hot', { kind: 'hot', minTenths: applySuggestion(LIMIT_SUGGESTIONS[2], 'F').min, maxTenths: null });
  assert.throws(() => buildReading({ id: 'r', unit: hot, tenths: parseTempInput('134.9', 'F'), initials: 'MR', now: at(10) }), /./);
});

test('whole-degree °F limits saved by 1.0.0 get their exact value back, anything else stays', () => {
  assert.equal(exactLimit(44, 'F'), fToC(400)); // 40 °F was stored as 4.4 °C and shown as 39.9 °F
  assert.equal(exactLimit(572, 'F'), fToC(1350));
  assert.equal(exactLimit(50, 'F'), 50);
  assert.equal(exactLimit(47, 'F'), 47); // no whole °F rounds to 4.7 °C
  assert.equal(exactLimit(44, 'C'), 44);
  assert.equal(exactLimit(null, 'F'), null);
  for (let whole = -76; whole <= 572; whole += 1) assert.equal(exactLimit(fToC(whole * 10), 'F'), fToC(whole * 10));
});

test('means and °C display round once, from the stored value', () => {
  assert.equal(meanTenths([44, 45]), 44.5);
  assert.equal(toScale(meanTenths([fToC(400), fToC(410)]), 'F'), 405);
  assert.equal(toScale(44.4, 'C'), 44);
  assert.equal(Object.is(toScale(-0.4, 'C'), -0), false);
});

test('an unfinished decimal is still the number typed so far', () => {
  assert.equal(parseEntry('5.', 'C'), 50);
  assert.equal(parseEntry('-18.', 'C'), -180);
  for (const text of ['', '-', '999']) assert.equal(parseEntry(text, 'C'), null, text);
});

test('a check reminder counts every unit that is due by then', () => {
  const units = [unit('a'), unit('b'), unit('c', { intervalHours: 6 })];
  const latest = new Map([['a', reading('r1', units[0], at(10), 30)], ['c', reading('r2', units[2], at(10), 30)]]);
  const plan = planChecks({ units, latest, settings: { ...REMINDERS_ON, openFrom: 480, openTo: 1320 }, now: at(10) });
  const by = (h) => [...(plan.find((p) => p.fireAt === at(h))?.unitIds ?? [])].sort();
  assert.deepEqual(by(14), ['a', 'b'], 'b was never read, so it is due as well');
  assert.deepEqual(by(16), ['a', 'b', 'c']);
});

test('the follow-up time shown is the time used', () => {
  assert.deepEqual([360, 600, 1320].map(clampFollowUp), [480, 600, 1260]);
});

test('a recheck after the last day of a range still counts in the text summary and names its origin in the CSV', () => {
  const u = unit('a');
  const out = reading('r1', u, at(23, 50), 90);
  const recheck = reading('r2', u, at(0, 20, 15), 40, { recheckOf: 'r1' });
  const day = { from: '2026-12-14', to: '2026-12-14', units: [u], ticks: [], items: [], scale: 'C' };
  const text = buildTextSummary({ ...day, readings: [out], linked: [recheck] });
  assert.match(text, /4\.0°C/);
  assert.doesNotMatch(text, /No recheck$/m);
  assert.match(buildTextSummary({ ...day, readings: [out] }), /No recheck$/m);
  const csv = readingsToCSV([u], [recheck], [out]).trim().split('\r\n');
  assert.equal(csv.length, 2, 'the origin is looked up, not listed');
  assert.match(csv[1], /2026-12-14 23:50,,41.0$/);
});

test('a backup survives a clock that was set back between a reading and its recheck', () => {
  const u = unit('a');
  const readings = [reading('r1', u, at(12), 90), reading('r2', u, at(11), 40, { recheckOf: 'r1' })];
  const data = { units: [u], actions: [], readings, items: [], ticks: [] };
  assert.equal(parseBackup(JSON.stringify(makeBackup(data, new Date()))).readings.length, 2);
});

test('a backup keeps °F precision and refuses finer or absurd values', () => {
  const u = unit('a', { maxTenths: fToC(400) });
  const json = (tenths) => JSON.stringify(makeBackup({ units: [u], actions: [], items: [], ticks: [], readings: [{ ...reading('r1', u, at(12), fToC(399)), tenths }] }, new Date()));
  assert.equal(parseBackup(json(fToC(399))).readings[0].tenths, fToC(399));
  assert.equal(parseBackup(json(fToC(399))).units[0].maxTenths, fToC(400));
  for (const bad of [43.91, 1e9, null, '40']) assert.throws(() => parseBackup(json(bad)), undefined, String(bad));
});

test('a reading dated in the future does not keep a unit off the due list', () => {
  const u = unit('a');
  assert.equal(boardStatus(u, reading('r1', u, at(12), 30), at(12) - 24 * HOUR), 'due');
  assert.equal(boardStatus(u, reading('r1', u, at(12), 30), at(12) - 60_000), 'ok', 'a minute of clock drift is fine');
});

test('a task tick needs a time a clock can show', () => {
  const tick = { id: 't', itemId: 'i', date: '2026-12-14', doneAt: at(9), initials: 'MR' };
  assert.equal(makeTick(tick).doneAt, at(9));
  assert.throws(() => makeTick({ ...tick, doneAt: 9_000_000_000_000_000 }));
});

test('a link that repeats a parameter opens the first value', () => {
  const known = new Set(['a', 'b']);
  assert.deepEqual(decodeQueue(['a,b', 'b'], known), ['a', 'b']);
  assert.deepEqual(decodeQueue([], known), []);
  assert.deepEqual(decodeQueue(undefined, known), []);
});

test('readings typed in °F and looked at in °C still give a drift that can be shown', () => {
  const u = unit('a', { maxTenths: fToC(400) });
  const crept = drift(u, [395, 390, 380, 370, 360].map((f, i) => reading(`r${i}`, u, at(12 - i), fToC(f))));
  assert.equal(differenceIn(crept, 'C'), 20);
  assert.equal(differenceIn(crept, 'F'), 35);
});

test('saving a unit without touching a limit keeps the limit, in either scale', () => {
  const max = fToC(400);
  assert.equal(editedLimit(max, '4.4', 'C'), max, 'typed as 40 °F, seen as 4.4 °C');
  assert.equal(editedLimit(max, '4,4', 'C'), max);
  assert.equal(editedLimit(43, '39.7', 'F'), 43);
  assert.equal(editedLimit(max, '4.5', 'C'), 45);
  assert.equal(editedLimit(max, '', 'C'), null);
  assert.equal(editedLimit(null, '5', 'C'), 50);
  assert.equal(editedLimit(null, '', 'C'), null);
});

test('a 1.0.0 backup tells its own scale; the device decides only when it does not', () => {
  assert.equal(backupScale([44, -178, 572], 'C'), 'F', 'a °F kitchen on a °C phone');
  assert.equal(backupScale([44, 47, -178], 'C'), 'F', 'one limit of half a degree');
  assert.equal(backupScale([28, -180, 570], 'F'), 'C', 'a °C kitchen on a US phone');
  assert.equal(backupScale([50], 'F'), 'F', '5 °C and 41 °F are the same');
  assert.equal(backupScale([], 'C'), 'C');
});

test('the printed totals count a recheck logged after the last day', () => {
  const u = unit('a');
  const out = reading('r1', u, at(23, 50), 90);
  const recheck = reading('r2', u, at(0, 20, 15), 40, { recheckOf: 'r1' });
  const html = buildReportHtml({
    from: '2026-12-14', to: '2026-12-14', units: [u], readings: [out], linked: [recheck], ticks: [], items: [], scale: 'C', kitchen: '', language: 'en', rtl: false,
    t: tEn, formatTime: String, formatDate: String,
  });
  assert.match(html, /<b>0<\/b>No recheck/);
});

test('the CSV gives the limits in °F too, after the columns 1.0.0 had', () => {
  const u = unit('a', { kind: 'hot', minTenths: fToC(1350), maxTenths: null });
  const [head, row] = readingsToCSV([u], [reading('r1', u, at(12), fToC(1349))]).split('\r\n').map((l) => l.split(','));
  assert.deepEqual(head.slice(-3), ['Recheck of', 'Limit min °F', 'Limit max °F']);
  assert.deepEqual([row[5], row.at(-2), row.at(-1)], ['134.9', '135.0', '']);
});
