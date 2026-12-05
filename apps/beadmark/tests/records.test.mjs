import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  appendTicket, assertDefectFree, assertProcessFree, assertStampFree, csvCell, makeBackup, makeProject, makeQualification,
  makeSettings, makeTicket, makeWelder, newId, parseBackup, parseDays, supersededIds, ticketCountFor, ticketsToCSV, validateDataset,
  STARTER_DEFECTS, CSV_HEADER,
} from '../src/domain/index.ts';
import { dataset, qual, ticket, welder } from './fixtures.mjs';

const rejects = (fn, re) => assert.throws(fn, re);

test('makeWelder trims, requires stamp and name, and caps length', () => {
  const w = makeWelder({ id: 'w1', stamp: '  W-014 ', name: ' Ana Ruiz ', notes: '' });
  assert.equal(w.stamp, 'W-014');
  assert.equal(w.name, 'Ana Ruiz');
  rejects(() => makeWelder({ id: 'w1', stamp: '', name: 'A', notes: '' }), /Stamp ID is required/);
  rejects(() => makeWelder({ id: 'w1', stamp: 'W', name: '  ', notes: '' }), /Name is required/);
  rejects(() => makeWelder({ id: 'w1', stamp: 'x'.repeat(21), name: 'A', notes: '' }), /20 characters/);
  assert.equal(makeWelder({ id: 'w1', stamp: 'W\u0000-1', name: 'A', notes: '' }).stamp, 'W-1');
});

test('makeQualification validates process and date', () => {
  assert.equal(makeQualification(qual('q', 'w1', 'GTAW', '2026-02-28')).process, 'GTAW');
  rejects(() => makeQualification(qual('q', 'w1', 'LASER', '2026-02-28')), /Unknown process/);
  rejects(() => makeQualification(qual('q', 'w1', 'SAW', '2026-02-29')), /does not exist/);
  rejects(() => makeQualification(qual('q', 'w1', 'SAW', '12/05/2026')), /Dates must look like/);
});

test('makeProject requires a name', () => {
  assert.equal(makeProject({ id: 'p', name: ' Pier 4 ', notes: '' }).name, 'Pier 4');
  rejects(() => makeProject({ id: 'p', name: '', notes: '' }), /required/);
});

test('makeTicket: REJECT needs a defect, ACCEPT has none, results are strict', () => {
  rejects(() => makeTicket(ticket('a', { result: 'REJECT' })), /Choose a defect type/);
  rejects(() => makeTicket(ticket('a', { result: 'ACCEPT', defect: 'Crack' })), /no defect type/);
  rejects(() => makeTicket(ticket('a', { result: 'PASS' })), /ACCEPT or REJECT/);
  rejects(() => makeTicket(ticket('a', { jointId: ' ' })), /Joint ID is required/);
  rejects(() => makeTicket(ticket('a', { correctsId: 'a' })), /cannot correct itself/);
  rejects(() => makeTicket(ticket('a', { loggedAt: 'yesterday' })), /logged time/);
  assert.equal(makeTicket(ticket('a', { result: 'REJECT', defect: 'Porosity', note: 'cluster' })).defect, 'Porosity');
});

test('settings parsing is strict', () => {
  assert.equal(parseDays(' 180 ', 'Window', 1, 3650), 180);
  for (const bad of ['', '-5', '1.5', '1e2', '0x10', '12 days', '999999']) rejects(() => parseDays(bad, 'Window', 1, 3650), /whole number|between/);
  rejects(() => parseDays('0', 'Window', 1, 3650), /between 1 and 3650/);
  assert.deepEqual(makeSettings({ windowDays: 365, leadDays: 0 }), { windowDays: 365, leadDays: 0 });
  rejects(() => makeSettings({ windowDays: 0, leadDays: 30 }), /window/);
  rejects(() => makeSettings({ windowDays: 180, leadDays: -1 }), /lead/);
  rejects(() => makeSettings({ windowDays: 180.5, leadDays: 1 }), /window/);
});

test('uniqueness helpers ignore case and the record itself', () => {
  const ws = [welder('w1', 'W-001'), welder('w2', 'W-002')];
  rejects(() => assertStampFree(ws, welder('w3', ' w-001 ')), /already uses/);
  assertStampFree(ws, welder('w1', 'W-001'));
  const qs = [qual('q1', 'w1', 'GMAW', '2026-01-01')];
  rejects(() => assertProcessFree(qs, qual('q2', 'w1', 'GMAW', '2026-02-01')), /already qualified/);
  assertProcessFree(qs, qual('q2', 'w2', 'GMAW', '2026-02-01'));
  assertProcessFree(qs, qual('q1', 'w1', 'GMAW', '2026-02-01'));
  rejects(() => assertDefectFree([{ id: 'a', label: 'Crack' }], { id: 'b', label: 'CRACK' }), /already in the list/);
});

test('appendTicket never replaces a ticket and returns a new array', () => {
  const data = dataset({ tickets: [ticket('a')] });
  const next = appendTicket(data, ticket('b', { date: '2026-10-01' }));
  assert.equal(next.length, 2);
  assert.equal(data.tickets.length, 1);
  rejects(() => appendTicket(data, ticket('a', { result: 'REJECT', defect: 'Crack' })), /cannot be changed/);
  rejects(() => appendTicket(data, ticket('c', { welderId: 'nope' })), /Choose a welder/);
  rejects(() => appendTicket(data, ticket('c', { projectId: 'nope' })), /Choose a project/);
});

test('corrections: target must exist and be corrected only once', () => {
  const data = dataset({ tickets: [ticket('a')] });
  const withFix = { ...data, tickets: appendTicket(data, ticket('b', { correctsId: 'a' })) };
  assert.deepEqual([...supersededIds(withFix.tickets)], ['a']);
  rejects(() => appendTicket(withFix, ticket('c', { correctsId: 'a' })), /already been corrected/);
  rejects(() => appendTicket(data, ticket('d', { correctsId: 'ghost' })), /not found/);
  assert.equal(appendTicket(withFix, ticket('e', { correctsId: 'b' })).length, 3);
});

test('ticketCountFor counts by welder or project', () => {
  const t = [ticket('a'), ticket('b', { welderId: 'w2' }), ticket('c', { projectId: 'p2' })];
  assert.equal(ticketCountFor(t, 'welderId', 'w1'), 2);
  assert.equal(ticketCountFor(t, 'projectId', 'p2'), 1);
});

test('validateDataset rejects broken collections', () => {
  const ok = dataset({ tickets: [ticket('a')] });
  assert.doesNotThrow(() => validateDataset(ok));
  rejects(() => validateDataset({ ...ok, welders: [...ok.welders, welder('w2', 'w-001')] }), /same stamp/);
  rejects(() => validateDataset({ ...ok, qualifications: [qual('q1', 'ghost', 'GMAW', '2026-01-01')] }), /missing welder/);
  rejects(() => validateDataset({ ...ok, qualifications: [...ok.qualifications, qual('q9', 'w1', 'GMAW', '2026-02-01')] }), /twice/);
  rejects(() => validateDataset({ ...ok, tickets: [ticket('a', { welderId: 'ghost' })] }), /missing welder/);
  rejects(() => validateDataset({ ...ok, tickets: [ticket('a', { projectId: 'ghost' })] }), /missing project/);
  rejects(() => validateDataset({ ...ok, tickets: [ticket('a'), ticket('a')] }), /Duplicate ticket/);
  rejects(() => validateDataset({ ...ok, defectTypes: [] }), /At least one defect/);
  rejects(() => validateDataset({ ...ok, tickets: [ticket('a', { correctsId: 'b' }), ticket('b', { correctsId: 'a' })] }), /loop/);
  rejects(() => validateDataset({ ...ok, tickets: [ticket('a', { correctsId: 'zzz' })] }), /not in the records/);
  rejects(() => validateDataset({ ...ok, tickets: [ticket('a'), ticket('b', { correctsId: 'a' }), ticket('c', { correctsId: 'a' })] }), /only once/);
});

test('starter defect list is the editable set from the brief', () => {
  assert.deepEqual(STARTER_DEFECTS.map((d) => d.label.toLowerCase()), [
    'porosity', 'undercut', 'crack', 'incomplete fusion', 'overlap', 'spatter', 'profile', 'other',
  ]);
});

test('csvCell neutralises formulas and quotes special characters', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell('-2'), "'-2");
  assert.equal(csvCell('@cmd'), "'@cmd");
  assert.equal(csvCell('\tx'), "'\tx");
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell('=A,B'), '"\'=A,B"');
  assert.equal(csvCell('plain'), 'plain');
});

test('ticketsToCSV lists tickets with corrections marked and injection guarded', () => {
  const data = dataset({
    tickets: [
      ticket('a', { jointId: '=cmd|x', date: '2026-10-02', result: 'REJECT', defect: 'Crack', note: 'a,b' }),
      ticket('b', { jointId: 'J-9', date: '2026-10-03', correctsId: 'a' }),
      ticket('c', { projectId: 'p2' }),
    ],
    projects: [{ id: 'p1', name: 'Tank farm', notes: '' }, { id: 'p2', name: 'Pier', notes: '' }],
  });
  const csv = ticketsToCSV(data);
  const lines = csv.split('\r\n');
  assert.equal(lines[0], CSV_HEADER.map(csvCell).join(','));
  assert.equal(lines.length, 5);
  assert.ok(lines[2]?.startsWith("Tank farm,'=cmd|x,2026-10-02,W-001,Ana Ruiz,GMAW,1G,WPS-1,REJECT,Crack,\"a,b\",Replaced by a correction,,"));
  assert.ok(lines[3]?.includes(",Counted,\"'=cmd|x, 2026-10-02\","));
  assert.ok(csv.endsWith('\r\n'));
  const onlyPier = ticketsToCSV(data, 'p2').trim().split('\r\n');
  assert.equal(onlyPier.length, 2);
  assert.ok(onlyPier[1]?.startsWith('Pier,'));
});

test('backup round-trips every record and setting', () => {
  const data = dataset({
    tickets: [ticket('a', { result: 'REJECT', defect: 'Crack' }), ticket('b', { correctsId: 'a' })],
    settings: { windowDays: 120, leadDays: 14 },
  });
  const json = JSON.stringify(makeBackup(data, new Date('2026-12-05T10:00:00Z')));
  const back = parseBackup(json);
  assert.deepEqual(back.welders, data.welders);
  assert.deepEqual(back.qualifications, data.qualifications);
  assert.deepEqual(back.tickets, data.tickets);
  assert.deepEqual(back.defectTypes, data.defectTypes);
  assert.deepEqual(back.settings, { windowDays: 120, leadDays: 14 });
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
});

test('backup parsing rejects malformed, foreign, newer and inconsistent files', () => {
  const good = JSON.parse(JSON.stringify(makeBackup(dataset({ tickets: [ticket('a')] }), new Date())));
  const mutate = (fn) => JSON.stringify(fn(structuredClone(good)));
  rejects(() => parseBackup('not json'), /not a BeadMark backup/);
  rejects(() => parseBackup('[]'), /not valid/);
  rejects(() => parseBackup(mutate((b) => ({ ...b, format: 'other' }))), /not a BeadMark backup/);
  rejects(() => parseBackup(mutate((b) => ({ ...b, version: 2 }))), /newer version/);
  rejects(() => parseBackup(mutate((b) => ({ ...b, version: 0 }))), /not supported/);
  rejects(() => parseBackup(mutate((b) => { delete b.tickets; return b; })), /incomplete/);
  rejects(() => parseBackup(mutate((b) => { b.tickets[0].welderId = 'ghost'; return b; })), /missing welder/);
  rejects(() => parseBackup(mutate((b) => { b.tickets[0].date = '2026-13-01'; return b; })), /Dates must look|does not exist/);
  rejects(() => parseBackup(mutate((b) => { b.tickets[0].result = 'MAYBE'; return b; })), /ACCEPT or REJECT/);
  rejects(() => parseBackup(mutate((b) => { b.tickets[0].jointId = 42; return b; })), /jointId is missing/);
  rejects(() => parseBackup(mutate((b) => { b.settings.windowDays = 'x'; return b; })), /not a number/);
  rejects(() => parseBackup(mutate((b) => { b.settings.windowDays = -1; return b; })), /window/);
  rejects(() => parseBackup(mutate((b) => { b.defectTypes = []; return b; })), /defect type/);
  rejects(() => parseBackup(mutate((b) => { delete b.settings; return b; })), /Settings is not valid/);
  rejects(() => parseBackup(mutate((b) => { b.welders.push({ ...b.welders[0], id: 'w9' }); return b; })), /same stamp/);
});

test('newId is prefixed and varies with the random source', () => {
  const a = newId('tk', 1_700_000_000_000, () => 0.1);
  const b = newId('tk', 1_700_000_000_000, () => 0.2);
  assert.match(a, /^tk_[0-9a-z]+$/);
  assert.notEqual(a, b);
});
