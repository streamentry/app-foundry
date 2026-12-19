import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, addMonths, assertDateKey, behindFrom, CSV_HEADER, creditsText, cycleProgress, cycleYears, daysBetween,
  describeDaysLeft, describeFee, describeGauge, describePace, ENTRY_STATUS_LABELS, formatCredits, formatMoney, inCycle,
  makeBackup, makeCertification, makeCycle, makeEntry, newId, openCycle, parseBackup, parseCredits, parseMoney,
  requiredPace, startNextCycle, suggestNextCycle, summarize, toCSV,
  categoryTotals, evidenceGaps, repeatDraft,
} from '../src/domain/certs.ts';

const cert = makeCertification({
  id: 'c1', issuer: 'Example Security Body', name: 'Security Analyst', credentialId: 'SA-1234',
  earnedOn: '2025-01-01', annualMinQuarters: 80, feeDue: '2027-01-15', feeMinor: 12500, notes: '',
});
const cycle = makeCycle({ id: 'y1', certId: 'c1', start: '2025-01-01', end: '2027-12-31', requiredQuarters: 480, closedOn: null });
const entry = (id, date, quarters, extra = {}) => makeEntry({
  id, certId: 'c1', cycleId: 'y1', date, title: 'Workshop', provider: '', category: 'training',
  quarters, evidence: '', note: '', status: 'logged', ...extra,
});

test('date keys reject impossible dates; day and month maths', () => {
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.throws(() => assertDateKey('2026-1-01'), RangeError);
  assert.equal(assertDateKey('2028-02-29'), '2028-02-29');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2027-11-30', 3), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-12-31', '2026-12-01'), -30);
  assert.ok(inCycle(cycle, '2025-01-01') && inCycle(cycle, '2027-12-31'));
  assert.ok(!inCycle(cycle, '2024-12-31') && !inCycle(cycle, '2028-01-01'));
});

test('quarter-credit parsing is strict and exact', () => {
  assert.equal(parseCredits(''), null);
  assert.equal(parseCredits('  '), null);
  assert.equal(parseCredits('1'), 4);
  assert.equal(parseCredits('1.5'), 6);
  assert.equal(parseCredits('1.50'), 6);
  assert.equal(parseCredits('0.25'), 1);
  assert.equal(parseCredits('12.75'), 51);
  assert.equal(parseCredits('9999.75'), 39999);
  for (const bad of ['-1', '1.2', '1.333', '0.1', '1e2', '1,5', 'abc', '.5', '10000', '1.']) {
    assert.throws(() => parseCredits(bad), RangeError, bad);
  }
  assert.equal(formatCredits(5), '1.25');
  assert.equal(formatCredits(4), '1.00');
  assert.equal(formatCredits(6), '1.50');
  assert.equal(formatCredits(0), '0.00');
  assert.equal(formatCredits(4003), '1,000.75');
  assert.equal(creditsText(4), '1');
  assert.equal(creditsText(6), '1.5');
  assert.equal(creditsText(7), '1.75');
  for (let q = 1; q < 50; q++) assert.equal(parseCredits(creditsText(q)), q);
});

test('strict money parsing', () => {
  assert.equal(parseMoney(''), null);
  assert.equal(parseMoney('125'), 12500);
  assert.equal(parseMoney('1,250.5'), 125050);
  for (const bad of ['-5', '1.234', '12,34', 'abc', '1e3', '$5']) assert.throws(() => parseMoney(bad), RangeError, bad);
  assert.equal(formatMoney(125050), '1,250.50');
  assert.equal(formatMoney(null), '');
});

test('validation trims, bounds and rejects bad input', () => {
  assert.throws(() => makeCertification({ ...cert, name: '   ' }), /required/);
  assert.throws(() => makeCertification({ ...cert, issuer: '' }), /required/);
  assert.throws(() => makeCertification({ ...cert, annualMinQuarters: 0 }), RangeError);
  assert.throws(() => makeCertification({ ...cert, feeMinor: -1 }), RangeError);
  assert.equal(makeCertification({ ...cert, name: '  Analyst\u0007  ' }).name, 'Analyst');
  assert.throws(() => makeCycle({ ...cycle, end: '2025-01-01' }), /end after/);
  assert.throws(() => makeCycle({ ...cycle, end: '2024-01-01' }), /end after/);
  assert.throws(() => makeCycle({ ...cycle, requiredQuarters: 2.5 }), RangeError);
  assert.throws(() => entry('e', '2026-01-01', 0), RangeError);
  assert.throws(() => entry('e', '2026-01-01', 1.5), RangeError);
  assert.throws(() => entry('e', '2026-01-01', 4, { status: 'approved' }), /Unknown status/);
  assert.throws(() => entry('e', '2026-01-01', 4, { category: 'gaming' }), /Unknown category/);
  assert.throws(() => entry('e', '2026-01-01', 4, { title: ' ' }), /required/);
});

test('no status ever claims issuer approval', () => {
  for (const label of Object.values(ENTRY_STATUS_LABELS)) assert.doesNotMatch(label, /approv|accept|verif|certif/i);
});

test('progress counts only in-cycle entries and tracks submitted credits', () => {
  const entries = [
    entry('e1', '2025-03-01', 40),
    entry('e2', '2025-09-01', 20, { status: 'submitted' }),
    entry('e3', '2024-12-31', 100), // before the cycle: shown, never counted
    makeEntry({ ...entry('e4', '2025-05-01', 8), cycleId: 'other' }),
  ];
  const p = cycleProgress(cycle, entries, '2026-01-01');
  assert.equal(p.loggedQuarters, 60);
  assert.equal(p.submittedQuarters, 20);
  assert.equal(p.entryCount, 3);
  assert.equal(p.outsideCount, 1);
  assert.equal(p.remainingQuarters, 420);
  assert.equal(p.totalDays, 1095);
  assert.equal(p.elapsedDays, 366);
  assert.equal(p.daysLeft, 729);
});

test('status: on pace, behind, complete, ended short, no target', () => {
  // One third through: straight-line expectation is 160 quarters; tolerance is 48.
  const today = addDays(cycle.start, 364);
  assert.equal(cycleProgress(cycle, [entry('a', '2025-06-01', 120)], today).status, 'onPace');
  assert.equal(cycleProgress(cycle, [entry('a', '2025-06-01', 100)], today).status, 'behind');
  assert.equal(cycleProgress(cycle, [entry('a', '2025-06-01', 480)], today).status, 'complete');
  assert.equal(cycleProgress(cycle, [entry('a', '2025-06-01', 479)], '2028-01-01').status, 'endedShort');
  assert.equal(cycleProgress(cycle, [entry('a', '2025-06-01', 480)], '2028-01-01').status, 'complete');
  assert.equal(cycleProgress({ ...cycle, requiredQuarters: null }, [], today).status, 'noTarget');
  // Before the cycle starts nothing is expected yet.
  const early = cycleProgress(cycle, [], '2024-06-01');
  assert.equal(early.elapsedDays, 0);
  assert.equal(early.status, 'onPace');
});

test('required pace handles zero, negative and short horizons', () => {
  assert.equal(requiredPace(0, 100), null);
  assert.equal(requiredPace(40, -1), null);
  assert.equal(requiredPace(40, 0), 40); // last day: everything remaining is due now
  assert.equal(requiredPace(40, 10), 40); // under a month left
  assert.equal(requiredPace(120, 364), 11); // 365 days ≈ 11.99 months → ceil(10.008)
  assert.equal(requiredPace(120, 365), 10); // 366 days ≈ 12.02 months → ceil(9.98)
  assert.equal(requiredPace(1, 3000), 1); // never rounds down to zero
  const p = cycleProgress(cycle, [entry('a', '2025-06-01', 480)], '2026-01-01');
  assert.equal(p.paceQuartersPerMonth, null);
  assert.equal(describePace(p), 'Target reached in your log');
  const ended = cycleProgress(cycle, [entry('a', '2025-06-01', 400)], '2028-02-01');
  assert.equal(ended.paceQuartersPerMonth, null);
  assert.equal(describePace(ended), 'Cycle ended 20.00 short in your log');
  assert.match(describePace(cycleProgress(cycle, [], '2026-01-01')), /^Needs \d+\.\d\d credits \/ month$/);
});

test('behind-from date is when straight-line pace overtakes the log plus tolerance', () => {
  const at = behindFrom(cycle, 0, '2025-01-01');
  assert.ok(at);
  // tolerance 48 of 480 quarters = 10% of 1095 days → behind once elapsed > 109.5 days
  assert.equal(daysBetween(cycle.start, at) + 1, 110);
  assert.equal(cycleProgress(cycle, [], addDays(at, -1)).status, 'onPace');
  assert.equal(cycleProgress(cycle, [], at).status, 'behind');
  assert.equal(behindFrom(cycle, 480, '2025-01-01'), null);
  assert.equal(behindFrom({ ...cycle, requiredQuarters: null }, 0, '2025-01-01'), null);
  assert.equal(behindFrom(cycle, 0, '2026-01-01'), null); // already behind: nothing to schedule
  assert.equal(behindFrom(cycle, 470, '2025-01-01'), null); // would never fall behind
});

test('cycle years split on anniversaries and check the annual minimum', () => {
  const years = cycleYears(cycle, [entry('a', '2025-02-01', 80), entry('b', '2026-02-01', 40)], 80, '2026-06-01');
  assert.equal(years.length, 3);
  assert.deepEqual(years.map((y) => [y.start, y.end]), [
    ['2025-01-01', '2025-12-31'], ['2026-01-01', '2026-12-31'], ['2027-01-01', '2027-12-31'],
  ]);
  assert.deepEqual(years.map((y) => y.met), [true, false, false]);
  assert.deepEqual(years.map((y) => y.current), [false, true, false]);
  const short = makeCycle({ ...cycle, end: '2026-06-30' });
  assert.equal(cycleYears(short, [], null, '2026-01-01').at(-1).end, '2026-06-30');
  assert.equal(cycleYears(short, [], null, '2026-01-01')[0].met, null);
});

test('starting a new cycle archives the old one and keeps every entry', () => {
  const entries = [entry('e1', '2025-03-01', 40), entry('e2', '2027-11-01', 8)];
  const suggestion = suggestNextCycle(cycle);
  assert.deepEqual(suggestion, { start: '2028-01-01', end: '2030-12-31', requiredQuarters: 480 });
  const next = { id: 'y2', certId: 'c1', ...suggestion, closedOn: null };
  const cycles = startNextCycle([cycle], next, '2027-12-20');
  assert.equal(cycles.length, 2);
  assert.equal(cycles[0].closedOn, '2027-12-20');
  assert.equal(openCycle('c1', cycles).id, 'y2');
  assert.equal(cycleProgress(cycles[0], entries, '2028-01-05').loggedQuarters, 48);
  assert.equal(cycleProgress(cycles[1], entries, '2028-01-05').loggedQuarters, 0);
  assert.equal(entries.length, 2);
  assert.equal(cycle.closedOn, null); // input not mutated
  assert.throws(() => startNextCycle(cycles, { ...next, id: 'y3', start: '2027-06-01' }, '2028-01-01'), /must start after/);
  assert.throws(() => startNextCycle([cycle], { ...next, id: 'y1' }, '2027-12-20'), /already exists/);
  assert.throws(() => startNextCycle([], next, '2027-12-20'), /no open cycle/);
  // Non-month cycles repeat their day length.
  const odd = makeCycle({ ...cycle, start: '2025-01-10', end: '2025-04-30' });
  assert.equal(daysBetween(odd.start, odd.end), daysBetween(suggestNextCycle(odd).start, suggestNextCycle(odd).end));
});

test('summaries sort problems first and describe dates in words', () => {
  const c2 = makeCertification({ ...cert, id: 'c2', name: 'Cloud Associate', feeDue: null });
  const y2 = makeCycle({ id: 'y2', certId: 'c2', start: '2026-01-01', end: '2028-12-31', requiredQuarters: null, closedOn: null });
  const [first, second] = summarize([c2, cert], [cycle, y2], [], '2026-06-01');
  assert.equal(first.cert.id, 'c1');
  assert.equal(first.progress.status, 'behind');
  assert.equal(first.feeDaysLeft, 228);
  assert.equal(second.progress.status, 'noTarget');
  assert.equal(describeDaysLeft(-2), 'Ended 2 days ago');
  assert.equal(describeDaysLeft(-1), 'Ended yesterday');
  assert.equal(describeDaysLeft(0), 'Ends today');
  assert.equal(describeDaysLeft(1), 'Ends tomorrow');
  assert.equal(describeDaysLeft(30), '30 days left');
  assert.equal(describeFee(null), null);
  assert.equal(describeFee(-1), 'Fee date passed 1 day ago');
  assert.equal(describeFee(0), 'Fee due today');
  assert.equal(describeFee(5), 'Fee due in 5 days');
});

test('gauge has a full text equivalent', () => {
  const p = cycleProgress(cycle, [entry('a', '2025-06-01', 6)], '2025-01-01');
  assert.equal(describeGauge(p), '1.5 of 120 credits logged, 1 percent. 0 percent of the cycle has passed.');
  const n = cycleProgress({ ...cycle, requiredQuarters: null }, [entry('a', '2025-06-01', 5)], '2027-12-31');
  assert.equal(describeGauge(n), '1.25 credits logged, no target set. 100 percent of the cycle has passed.');
});

test('CSV evidence ledger escapes quotes and neutralises spreadsheet formulas', () => {
  const entries = [
    entry('e1', '2025-03-01', 5, { provider: '=HYPERLINK("x")', note: 'a, "b"', evidence: '+cmd', status: 'submitted' }),
    entry('e2', '2024-03-01', 4, { title: '@SUM(A1)' }),
  ];
  const csv = toCSV([cert], [cycle], entries);
  const lines = csv.split('\r\n');
  assert.equal(lines[0], CSV_HEADER.join(','));
  assert.ok(lines[1].startsWith('Security Analyst,Example Security Body,SA-1234,2025-01-01,2027-12-31,Current,2024-03-01,\'@SUM(A1)'));
  assert.ok(lines[1].includes(',No,'));
  assert.ok(lines[2].includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(lines[2].includes('"a, ""b"""'));
  assert.ok(lines[2].includes(",'+cmd,"));
  assert.ok(lines[2].includes(',1.25,Submitted to issuer,Yes,'));
  assert.ok(csv.endsWith('\r\n'));
  assert.equal(toCSV([], [], entries).split('\r\n').length, 2); // orphans skipped
});

test('backup round-trips and rejects broken links, duplicates, bad versions and foreign files', () => {
  const archived = makeCycle({ id: 'y0', certId: 'c1', start: '2022-01-01', end: '2024-12-31', requiredQuarters: 480, closedOn: '2024-12-20' });
  const entries = [entry('e1', '2025-03-01', 5), makeEntry({ ...entry('e0', '2023-03-01', 8), cycleId: 'y0' })];
  const json = JSON.stringify(makeBackup([cert], [archived, cycle], entries, new Date('2026-12-04T00:00:00Z')));
  const restored = parseBackup(json);
  assert.deepEqual(restored.certifications, [cert]);
  assert.deepEqual(restored.cycles, [archived, cycle]);
  assert.deepEqual(restored.entries, entries);

  const mutate = (fn) => { const b = JSON.parse(json); fn(b); return JSON.stringify(b); };
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].cycleId = 'nope'; })), /missing certification or cycle/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].certId = 'nope'; })), /missing certification or cycle/);
  assert.throws(() => parseBackup(mutate((b) => { b.cycles[0].certId = 'nope'; })), /missing certification/);
  assert.throws(() => parseBackup(mutate((b) => { b.certifications.push({ ...b.certifications[0] }); })), /duplicate certifications/);
  assert.throws(() => parseBackup(mutate((b) => { b.cycles.push({ ...b.cycles[0] }); })), /duplicate cycles/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries.push({ ...b.entries[0] }); })), /duplicate credit entries/);
  assert.throws(() => parseBackup(mutate((b) => { b.cycles[0].closedOn = null; })), /exactly one current cycle/);
  assert.throws(() => parseBackup(mutate((b) => { b.cycles[1].closedOn = '2026-01-01'; })), /exactly one current cycle/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].quarters = 1.5; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].quarters = '5'; })), /not a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].status = 'approved'; })), /Unknown status/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].date = '2026-02-30'; })), /does not exist/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.cycles; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 0; })), /not supported/);
  assert.throws(() => parseBackup('{"format":"acrefolio-backup","version":1}'), /not a CertOak backup/);
  assert.throws(() => parseBackup('[]'), /not valid/);
  assert.throws(() => parseBackup('not json'), /not a CertOak backup/);
  // Second cert with an entry pointing at the first cert's cycle.
  const crossed = mutate((b) => {
    b.certifications.push({ ...b.certifications[0], id: 'c2' });
    b.cycles.push({ ...b.cycles[1], id: 'y9', certId: 'c2' });
    b.entries[0].certId = 'c2';
  });
  assert.throws(() => parseBackup(crossed), /wrong certification/);
});

test('ids are prefixed', () => {
  assert.match(newId('cert', 1, () => 0.5), /^cert_1[0-9a-z]{6}$/);
});

test('category totals count only in-cycle entries of this cycle, in category order', () => {
  const entries = [
    entry('t1', '2025-03-01', 8, { category: 'webinar' }),
    entry('t2', '2025-04-01', 4, { category: 'training' }),
    entry('t3', '2026-01-01', 2, { category: 'training' }),
    entry('t4', '2024-12-31', 100, { category: 'conference' }), // outside the cycle
    makeEntry({ ...entry('t5', '2025-05-01', 40, { category: 'teaching' }), cycleId: 'y2' }), // other cycle
  ];
  const totals = categoryTotals(cycle, entries);
  assert.deepEqual(totals, [
    { category: 'training', quarters: 6 },
    { category: 'webinar', quarters: 8 },
  ]);
  const sum = totals.reduce((s, t) => s + t.quarters, 0);
  assert.equal(sum, cycleProgress(cycle, entries, '2026-06-01').loggedQuarters);
  assert.deepEqual(categoryTotals(cycle, []), []);
});

test('repeatDraft copies reusable fields and starts a fresh logged draft', () => {
  const source = entry('s1', '2025-03-01', 5, {
    title: 'CISSP course', provider: 'Vendor', category: 'training', evidence: 'cert-123', note: 'kept out', status: 'submitted',
  });
  assert.deepEqual(repeatDraft(source, '2026-06-01'), {
    date: '2026-06-01', title: 'CISSP course', provider: 'Vendor', category: 'training',
    quarters: 5, evidence: '', note: '', status: 'logged',
  });
  assert.equal(source.status, 'submitted'); // input not mutated
  assert.throws(() => repeatDraft(source, '2026-02-30'), RangeError);
});

test('evidence gaps treat whitespace as missing and ignore outside or other-cycle entries', () => {
  const entries = [
    entry('g1', '2025-03-01', 4, { evidence: '   ' }),
    entry('g2', '2025-04-01', 8, { evidence: 'https://example.test/c/1' }),
    entry('g3', '2025-05-01', 6, { evidence: '' }),
    entry('g4', '2024-12-31', 40, { evidence: '' }), // outside the cycle
    makeEntry({ ...entry('g5', '2025-06-01', 40, { evidence: '' }), cycleId: 'y2' }), // other cycle
  ];
  assert.deepEqual(evidenceGaps(cycle, entries), { count: 2, quarters: 10 });
  assert.deepEqual(evidenceGaps(cycle, []), { count: 0, quarters: 0 });
});
