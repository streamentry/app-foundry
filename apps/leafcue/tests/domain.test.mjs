import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysBetween, isDayKey } from '../src/dates.ts';
import {
  bySchedule, cleanInput, daysUntil, dueLabel, editPlant, makePlant, nextDue, parsePlants, planReminders,
  rhythm, snoozePlant, statusOf, thirst, undoWater, waterPlant,
} from '../src/domain.ts';

const TODAY = '2026-12-14';
const fern = (over = {}) => makePlant('a', { name: 'Fern', spot: 'bath', intervalDays: 4, lastWatered: '2026-12-12', ...over }, TODAY);

test('day arithmetic handles month ends, leap days and bad keys', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-12-14', '2026-12-10'), -4);
  assert.equal(isDayKey('2026-02-30'), false);
  assert.equal(isDayKey('2026-2-3'), false);
  assert.throws(() => daysBetween('x', TODAY), RangeError);
});

test('a plant is due interval days after its last watering', () => {
  const p = fern();
  assert.equal(nextDue(p), '2026-12-16');
  assert.equal(daysUntil(p, TODAY), 2);
  assert.equal(statusOf(p, TODAY), 'ok');
  assert.equal(statusOf(p, '2026-12-15'), 'soon');
  assert.equal(statusOf(p, '2026-12-16'), 'today');
  assert.equal(statusOf(p, '2026-12-17'), 'late');
  assert.equal(dueLabel(p, '2026-12-18'), '2 days late');
  assert.equal(dueLabel(p, '2026-12-17'), '1 day late');
  assert.equal(dueLabel(p, '2026-12-15'), 'Tomorrow');
});

test('thirst runs 0 to 1 at the due day and is capped when late', () => {
  const p = fern();
  assert.equal(thirst(p, '2026-12-12'), 0);
  assert.equal(thirst(p, '2026-12-14'), 0.5);
  assert.equal(thirst(p, '2026-12-16'), 1);
  assert.equal(thirst(p, '2027-03-01'), 1.5);
});

test('input is validated and cleaned', () => {
  const ok = { name: '  Snake   plant ', spot: 'living', intervalDays: 14, lastWatered: TODAY };
  assert.equal(cleanInput(ok, TODAY).name, 'Snake plant');
  for (const bad of [
    { name: '   ' }, { name: 'x'.repeat(41) }, { spot: 'attic' }, { intervalDays: 0 }, { intervalDays: 91 },
    { intervalDays: 2.5 }, { lastWatered: '2026-13-01' }, { lastWatered: '2026-12-15' },
  ]) assert.throws(() => cleanInput({ ...ok, ...bad }, TODAY), RangeError);
});

test('watering is idempotent, never moves lastWatered back, and can be undone', () => {
  const p = fern();
  const w = waterPlant(p, TODAY);
  assert.equal(w.lastWatered, TODAY);
  assert.deepEqual(w.history, ['2026-12-12', TODAY]);
  assert.equal(waterPlant(w, TODAY), w);
  assert.equal(waterPlant(w, '2026-12-01').lastWatered, TODAY);
  assert.deepEqual(undoWater(w), p);
  assert.equal(undoWater(p), p, 'the only watering on record is kept');
});

test('history is capped at 60 days', () => {
  let p = fern({ lastWatered: '2026-01-01' });
  for (let i = 1; i <= 80; i++) p = waterPlant(p, addDays('2026-01-01', i));
  assert.equal(p.history.length, 60);
  assert.equal(p.lastWatered, addDays('2026-01-01', 80));
});

test('editing keeps history and records a new last-watered day', () => {
  const p = waterPlant(fern(), TODAY);
  const e = editPlant(p, { name: 'Boston fern', spot: 'bath', intervalDays: 5, lastWatered: TODAY }, TODAY);
  assert.deepEqual(e.history, p.history);
  assert.equal(e.intervalDays, 5);
  const back = editPlant(p, { name: 'Fern', spot: 'bath', intervalDays: 4, lastWatered: '2026-12-13' }, TODAY);
  assert.ok(back.history.includes('2026-12-13'));
});

test('schedule order: most overdue first, ties by name', () => {
  const a = fern({ lastWatered: '2026-12-01' });
  const b = { ...fern({ name: 'Aloe', lastWatered: '2026-12-01' }), id: 'b' };
  const c = { ...fern({ name: 'Cactus', intervalDays: 30 }), id: 'c' };
  assert.deepEqual(bySchedule([c, a, b], TODAY).map((p) => p.name), ['Aloe', 'Fern', 'Cactus']);
});

test('reminders: due day, one nudge for plants already due, capped', () => {
  const ok = fern();
  const late = { ...fern({ name: 'Aloe', lastWatered: '2026-12-01' }), id: 'b' };
  const r = planReminders([ok, late], TODAY);
  assert.deepEqual(r.map((x) => [x.plantId, x.on]), [['b', '2026-12-15'], ['a', '2026-12-16']]);
  const many = Array.from({ length: 100 }, (_, i) => ({ ...fern(), id: String(i) }));
  assert.equal(planReminders(many, TODAY).length, 48);
  assert.equal(planReminders(many, TODAY, 5).length, 5);
});

test('snoozing a due plant moves its due day to tomorrow without a watering', () => {
  const due = fern({ lastWatered: '2026-12-10' });
  assert.equal(statusOf(due, TODAY), 'today');
  const s = snoozePlant(due, TODAY);
  assert.equal(s.snoozedUntil, '2026-12-15');
  assert.equal(s.lastWatered, '2026-12-10');
  assert.deepEqual(s.history, due.history);
  assert.equal(nextDue(s), '2026-12-15');
  assert.equal(statusOf(s, TODAY), 'soon');
  assert.equal(dueLabel(s, TODAY), 'Tomorrow');
  assert.deepEqual(planReminders([s], TODAY).map((r) => [r.on, r.body]), [['2026-12-15', 'Due today · every 4 days']]);
  assert.throws(() => snoozePlant(due, 'x'), RangeError);
});

test('watering clears a snooze, watering an older day keeps it', () => {
  const s = snoozePlant(fern({ lastWatered: '2026-12-10' }), TODAY);
  assert.equal(waterPlant(s, '2026-12-01').snoozedUntil, '2026-12-15');
  const w = waterPlant(s, TODAY);
  assert.equal('snoozedUntil' in w, false);
  assert.equal(w.lastWatered, TODAY);
});

test('editing clears a snooze only when the schedule changes', () => {
  const s = snoozePlant(fern({ lastWatered: '2026-12-10' }), TODAY);
  const same = editPlant(s, { name: 'Boston fern', spot: 'bath', intervalDays: 4, lastWatered: '2026-12-10' }, TODAY);
  assert.equal(same.snoozedUntil, '2026-12-15');
  const interval = editPlant(s, { name: 'Fern', spot: 'bath', intervalDays: 5, lastWatered: '2026-12-10' }, TODAY);
  assert.equal('snoozedUntil' in interval, false);
});

test('saved snoozes are kept only when valid and later than the last watering', () => {
  const base = fern({ lastWatered: '2026-12-10' });
  const parsed = parsePlants([
    { ...base, id: 'm', snoozedUntil: '2026-13-01' },
    { ...base, id: 'n', snoozedUntil: 42 },
    { ...base, id: 'o', snoozedUntil: '2026-12-10' },
    { ...base, id: 'k', snoozedUntil: '2026-12-15' },
  ]);
  assert.deepEqual(parsed.map((p) => p.id), ['m', 'n', 'o', 'k']);
  for (const p of parsed.slice(0, 3)) assert.equal('snoozedUntil' in p, false);
  assert.equal(parsed[3].snoozedUntil, '2026-12-15');
  assert.equal('snoozedUntil' in parsePlants([base])[0], false);
});

test('saved data is validated, deduplicated and repaired', () => {
  const good = fern();
  const parsed = parsePlants([
    good, good, null, 5, { ...good, id: 'x', name: '' }, { ...good, id: 'y', spot: 'attic' },
    { ...good, id: 'z', intervalDays: 0 }, { ...good, id: 'w', lastWatered: 'nope' },
    { ...good, id: 'h', history: ['2026-12-01', 'bad', 7, '2026-12-12'] },
  ]);
  assert.deepEqual(parsed.map((p) => p.id), ['a', 'h']);
  assert.deepEqual(parsed[1].history, ['2026-12-01', '2026-12-12']);
  assert.deepEqual(parsePlants('nope'), []);
});

test('rhythm needs three distinct valid watering days', () => {
  assert.equal(rhythm([]), null);
  assert.equal(rhythm(['2026-12-01', '2026-12-05']), null);
  assert.equal(rhythm(['2026-12-01', '2026-12-01', '2026-12-05']), null);
  assert.equal(rhythm(['2026-12-01', 'nope', '2026-12-05', '2026-13-01']), null);
});

test('rhythm is the median gap between waterings', () => {
  assert.equal(rhythm(['2026-12-01', '2026-12-04', '2026-12-11', '2026-12-14']), 3);
  assert.equal(rhythm(['2026-12-01', '2026-12-03', '2026-12-08']), 4);
  assert.equal(rhythm(['2026-12-14', '2026-12-01', '2026-12-11', '2026-12-04']), 3);
});

test('rhythm clamps to the interval range and ignores invalid keys', () => {
  assert.equal(rhythm(['2026-01-01', '2026-06-01', '2026-12-01']), 90);
  assert.equal(rhythm(['2026-12-01', '2026-12-02', '2026-12-03']), 1);
  assert.equal(rhythm(['2026-12-01', 'bad', '2026-12-04', '2026-12-11', '2026-12-14']), 3);
});
