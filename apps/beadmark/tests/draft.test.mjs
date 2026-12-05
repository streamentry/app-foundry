import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendTicket, continuityBoard, defaultProcessFor, draftToTicket, initialDraft } from '../src/domain/index.ts';
import { dataset, qual, SETTINGS, ticket, TODAY, welder } from './fixtures.mjs';

const ctx = { id: 'new', today: TODAY, loggedAt: '2026-12-05T09:00:00.000Z', correctsId: null };
const boardOf = (data) => continuityBoard(data.welders, data.qualifications, data.tickets, SETTINGS, TODAY);

test('default process is the one closest to lapsing', () => {
  const data = dataset({ qualifications: [qual('q1', 'w1', 'GMAW', '2026-11-01'), qual('q2', 'w1', 'SMAW', '2026-08-01')] });
  assert.equal(defaultProcessFor('w1', boardOf(data)), 'SMAW');
  assert.equal(defaultProcessFor('nobody', boardOf(data)), null);
  assert.equal(defaultProcessFor(null, boardOf(data)), null);
});

test('a new draft carries project, position and WPS from the latest ticket', () => {
  const data = dataset({
    projects: [{ id: 'p1', name: 'A', notes: '' }, { id: 'p2', name: 'B', notes: '' }],
    tickets: [ticket('a', { projectId: 'p1', position: '1G', wps: 'W1', loggedAt: '2026-10-01T00:00:00.000Z' }), ticket('b', { projectId: 'p2', position: '3G', wps: 'W2', loggedAt: '2026-11-01T00:00:00.000Z' })],
  });
  const d = initialDraft(data, boardOf(data), TODAY, { welderId: 'w1' });
  assert.equal(d.projectId, 'p2');
  assert.equal(d.position, '3G');
  assert.equal(d.wps, 'W2');
  assert.equal(d.date, TODAY);
  assert.equal(d.jointId, '');
  assert.equal(d.process, 'GMAW');
  assert.equal(initialDraft(dataset(), [], TODAY, {}).projectId, 'p1');
  assert.equal(initialDraft(dataset({ projects: [] }), [], TODAY, {}).projectId, null);
});

test('a correction draft copies the original ticket', () => {
  const original = ticket('a', { result: 'REJECT', defect: 'Undercut', note: 'edge', position: '2G' });
  const d = initialDraft(dataset({ tickets: [original] }), [], TODAY, { original });
  assert.equal(d.jointId, 'J-a');
  assert.equal(d.defectId, 'df2');
  assert.equal(d.position, '2G');
  assert.equal(d.note, 'edge');
});

test('draftToTicket ACCEPT has no defect and REJECT takes the chosen label', () => {
  const data = dataset();
  const base = { ...initialDraft(data, boardOf(data), TODAY, { welderId: 'w1' }), jointId: 'J-7' };
  const ok = draftToTicket(base, 'ACCEPT', data, ctx);
  assert.equal(ok.result, 'ACCEPT');
  assert.equal(ok.defect, '');
  assert.equal(ok.welderId, 'w1');
  const bad = draftToTicket({ ...base, defectId: 'df1', note: 'cluster' }, 'REJECT', data, ctx);
  assert.equal(bad.defect, 'Porosity');
  assert.equal(bad.note, 'cluster');
  assert.equal(draftToTicket({ ...base, defectId: 'df1' }, 'ACCEPT', data, ctx).defect, '');
});

test('draftToTicket reports each missing or invalid input in plain words', () => {
  const data = dataset();
  const base = { ...initialDraft(data, boardOf(data), TODAY, { welderId: 'w1' }), jointId: 'J-7' };
  assert.throws(() => draftToTicket({ ...base, projectId: null }, 'ACCEPT', data, ctx), /Choose a project/);
  assert.throws(() => draftToTicket({ ...base, welderId: null }, 'ACCEPT', data, ctx), /Choose a welder/);
  assert.throws(() => draftToTicket({ ...base, process: null }, 'ACCEPT', data, ctx), /welding process/);
  assert.throws(() => draftToTicket({ ...base, jointId: '  ' }, 'ACCEPT', data, ctx), /Joint ID is required/);
  assert.throws(() => draftToTicket({ ...base, date: '2026-12-06' }, 'ACCEPT', data, ctx), /future/);
  assert.throws(() => draftToTicket(base, 'REJECT', data, ctx), /Choose a defect type before rejecting/);
});

test('logging a ticket resets continuity for that process; a correction moves it to the right welder', () => {
  const data = dataset({
    welders: [welder('w1', 'W-001'), welder('w2', 'W-002')],
    qualifications: [qual('q1', 'w1', 'GMAW', '2026-01-01'), qual('q2', 'w2', 'GMAW', '2026-01-01')],
  });
  assert.equal(boardOf(data).every((b) => b.worstStatus === 'lapsed'), true);
  const wrong = draftToTicket({ ...initialDraft(data, [], TODAY, { welderId: 'w1' }), jointId: 'J-1', process: 'GMAW' }, 'ACCEPT', data, ctx);
  const afterWrong = { ...data, tickets: appendTicket(data, wrong) };
  assert.equal(boardOf(afterWrong).find((b) => b.welder.id === 'w1').worstStatus, 'ok');
  const fix = draftToTicket({ ...initialDraft(afterWrong, [], TODAY, { original: wrong }), welderId: 'w2' }, 'ACCEPT', afterWrong, { ...ctx, id: 'fix', correctsId: wrong.id });
  const afterFix = { ...afterWrong, tickets: appendTicket(afterWrong, fix) };
  const board = boardOf(afterFix);
  assert.equal(board.find((b) => b.welder.id === 'w1').worstStatus, 'lapsed');
  assert.equal(board.find((b) => b.welder.id === 'w2').worstStatus, 'ok');
});
