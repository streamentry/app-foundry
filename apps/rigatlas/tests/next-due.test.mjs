import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeComponent, makeEntry, makeRig } from '../src/domain/rig.ts';
import { summarizeComponent } from '../src/domain/due.ts';
import { previewNextDue, previewSummary } from '../src/domain/next-due.ts';

const rig = makeRig({ id: 'r1', name: 'Coach', kind: 'classA', distanceUnit: 'mi', notes: '' });
const component = (over = {}) => makeComponent({
  id: 'c1', rigId: 'r1', name: 'Generator', kind: 'generator',
  intervalMonths: null, intervalDistance: null, intervalHours: null,
  hourMeter: 'generator', manualRef: '', notes: '', ...over,
});
const entry = (over = {}) => makeEntry({
  id: 'e1', componentId: 'c1', date: '2026-01-10', odometer: null, hours: null,
  performer: 'diy', shop: '', costMinor: null, manualRef: '', note: '', ...over,
});
const draft = (over = {}) => ({ id: 'draft', date: '2026-03-01', odometer: 42000, hours: 550, ...over });

test('null when the draft has no date', () => {
  assert.equal(previewNextDue(rig, component({ intervalMonths: 6 }), draft({ date: null }), []), null);
});

test('null when the component has no interval at all', () => {
  assert.equal(previewNextDue(rig, component(), draft(), []), null);
});

test('null when another entry of the same component is later than the draft', () => {
  const later = entry({ id: 'later', date: '2026-04-01' });
  assert.equal(previewNextDue(rig, component({ intervalMonths: 6 }), draft(), [later]), null);
});

test('null when another entry of the same component is on the same day', () => {
  const sameDay = entry({ id: 'same', date: '2026-03-01' });
  assert.equal(previewNextDue(rig, component({ intervalMonths: 6 }), draft(), [sameDay]), null);
});

test('a later entry of a different component does not block the preview', () => {
  const other = entry({ id: 'other', componentId: 'c2', date: '2026-04-01' });
  assert.notEqual(previewNextDue(rig, component({ intervalMonths: 6 }), draft(), [other]), null);
});

test('editing the latest entry itself is allowed (same id is skipped)', () => {
  const self = entry({ id: 'edit', date: '2026-03-01', odometer: 42000 });
  const lines = previewNextDue(rig, component({ intervalMonths: 6 }), draft({ id: 'edit' }), [self]);
  assert.deepEqual(lines, [{ dimension: 'time', dueAt: '2026-09-01', text: '2026-09-01' }]);
});

test('time: month interval clamps to the end of the month', () => {
  const lines = previewNextDue(rig, component({ intervalMonths: 4 }), draft({ date: '2026-08-31' }), []);
  assert.deepEqual(lines, [{ dimension: 'time', dueAt: '2026-12-31', text: '2026-12-31' }]);
});

test('distance: odometer plus interval, in the rig unit', () => {
  const lines = previewNextDue(rig, component({ intervalDistance: 3000 }), draft({ odometer: 42180 }), []);
  assert.deepEqual(lines, [{ dimension: 'distance', dueAt: 45180, text: '45,180 mi' }]);
});

test('distance: missing odometer reading gives a null due point', () => {
  const lines = previewNextDue(rig, component({ intervalDistance: 3000 }), draft({ odometer: null }), []);
  assert.deepEqual(lines, [{ dimension: 'distance', dueAt: null, text: 'Needs an odometer reading' }]);
});

test('hours: generator and engine hour labels', () => {
  const gen = previewNextDue(rig, component({ intervalHours: 100 }), draft({ hours: 550 }), []);
  assert.deepEqual(gen, [{ dimension: 'hours', dueAt: 650, text: '650 gen hrs' }]);
  const eng = previewNextDue(rig, component({ intervalHours: 250, hourMeter: 'engine' }), draft({ hours: 1200 }), []);
  assert.deepEqual(eng, [{ dimension: 'hours', dueAt: 1450, text: '1,450 eng hrs' }]);
});

test('hours: missing hour reading gives a null due point', () => {
  const lines = previewNextDue(rig, component({ intervalHours: 100 }), draft({ hours: null }), []);
  assert.deepEqual(lines, [{ dimension: 'hours', dueAt: null, text: 'Needs an hour reading' }]);
});

test('lines come in time, distance, hours order', () => {
  const lines = previewNextDue(rig, component({ intervalMonths: 6, intervalDistance: 3000, intervalHours: 100 }), draft(), []);
  assert.deepEqual(lines.map((l) => l.dimension), ['time', 'distance', 'hours']);
});

test('previewSummary joins scheduled texts and skips missing readings', () => {
  assert.equal(previewSummary([]), '');
  assert.equal(previewSummary([{ dimension: 'distance', dueAt: null, text: 'Needs an odometer reading' }]), '');
  assert.equal(previewSummary([{ dimension: 'time', dueAt: '2027-06-04', text: '2027-06-04' }]), '2027-06-04');
  assert.equal(
    previewSummary([
      { dimension: 'time', dueAt: '2027-06-04', text: '2027-06-04' },
      { dimension: 'distance', dueAt: null, text: 'Needs an odometer reading' },
      { dimension: 'distance', dueAt: 47180, text: '47,180 mi' },
    ]),
    '2027-06-04 or 47,180 mi, whichever first',
  );
});

test('agrees with summarizeComponent once the draft is saved as the latest service', () => {
  const comp = component({ intervalMonths: 6, intervalDistance: 3000, intervalHours: 100 });
  const earlier = entry({ id: 'old', date: '2026-01-10', odometer: 40000, hours: 500 });
  const draftEntry = entry({ id: 'draft', date: '2026-03-01', odometer: 42000, hours: 550 });
  const meters = { odometer: 45000, generator: 600, engine: null };
  const lines = previewNextDue(rig, comp, draft(), [earlier]);
  const summary = summarizeComponent(rig, comp, [earlier, draftEntry], meters, '2026-03-02');

  assert.notEqual(lines, null);
  assert.equal(lines.length, summary.lines.length);
  for (const line of lines) {
    const match = summary.lines.find((s) => s.dimension === line.dimension);
    assert.ok(match, `summary has a ${line.dimension} line`);
    assert.equal(line.dueAt, match.dueAt, `${line.dimension} dueAt`);
  }
});

test('agrees with summarizeComponent when the distance reading is missing', () => {
  const comp = component({ intervalMonths: 6, intervalDistance: 3000 });
  const earlier = entry({ id: 'old', date: '2026-01-10', odometer: 40000 });
  const draftEntry = entry({ id: 'draft', date: '2026-03-01', odometer: null });
  const lines = previewNextDue(rig, comp, draft({ odometer: null, hours: null }), [earlier]);
  const summary = summarizeComponent(rig, comp, [earlier, draftEntry], { odometer: 45000, generator: null, engine: null }, '2026-03-02');
  for (const line of lines) {
    const match = summary.lines.find((s) => s.dimension === line.dimension);
    assert.equal(line.dueAt, match.dueAt, `${line.dimension} dueAt`);
  }
});
