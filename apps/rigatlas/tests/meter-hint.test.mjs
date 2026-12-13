import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkMeterOrder, formatWhole } from '../src/domain/rig.ts';
import { meterHint, suggestedReading } from '../src/domain/meter-hint.ts';

const obs = [
  { source: 'reading', id: 'a', date: '2026-01-10', value: 100 },
  { source: 'service', id: 'b', date: '2026-03-10', value: 200 },
  { source: 'reading', id: 'c', date: '2026-05-10', value: 300 },
];
const hint = (text, date, extra = {}) => meterHint({ text, date, observations: obs, meter: 'odometer', unit: 'mi', ...extra });

test('no hint for empty, non-numeric or undated input', () => {
  assert.equal(hint('', '2026-04-01'), null);
  assert.equal(hint('   ', '2026-04-01'), null);
  assert.equal(hint('abc', '2026-04-01'), null);
  assert.equal(hint('12.5', '2026-04-01'), null);
  assert.equal(hint('250', null), null);
});

test('first reading when nothing is recorded yet', () => {
  assert.deepEqual(meterHint({ text: '250', date: '2026-04-01', observations: [], meter: 'odometer', unit: 'mi' }), {
    tone: 'ok', text: 'First reading for this meter',
  });
});

test('up delta since the latest earlier observation; same number rules as Save', () => {
  assert.deepEqual(hint('250', '2026-04-01'), { tone: 'ok', text: 'Up 50 mi since 2026-03-10' });
  assert.deepEqual(hint('1,250', '2026-06-01'), { tone: 'ok', text: 'Up 950 mi since 2026-05-10' });
  assert.deepEqual(hint(' 250 ', '2026-04-01'), { tone: 'ok', text: 'Up 50 mi since 2026-03-10' });
  // Save (parseWhole) rejects these, so the hint must not suggest they are fine.
  assert.equal(hint('2 50', '2026-04-01'), null);
  assert.equal(hint('4,52,00', '2026-06-01'), null);
  assert.equal(hint('12.5', '2026-06-01'), null);
});

test('same value reports Same as', () => {
  assert.deepEqual(hint('200', '2026-04-01'), { tone: 'ok', text: 'Same as 2026-03-10' });
});

test('lower than an earlier observation warns', () => {
  assert.deepEqual(hint('150', '2026-04-01'), {
    tone: 'warn', text: 'Lower than 200 mi on 2026-03-10 · Save will ask',
  });
});

test('higher than a later observation warns', () => {
  assert.deepEqual(hint('250', '2026-02-01'), {
    tone: 'warn', text: 'Higher than 200 mi on 2026-03-10 · Save will ask',
  });
});

test('hour meters use hrs', () => {
  const h = meterHint({ text: '75', date: '2026-04-01', observations: [{ source: 'service', id: 'h', date: '2026-03-01', value: 70 }], meter: 'generator', unit: 'mi' });
  assert.deepEqual(h, { tone: 'ok', text: 'Up 5 hrs since 2026-03-01' });
});

test('excludeId ignores the record being edited', () => {
  // Editing b (200) to 150 on its own date: without excludeId it conflicts with the record itself.
  assert.equal(hint('150', '2026-03-10').tone, 'warn');
  // With excludeId, only a (100) is earlier, so 150 is fine and compared against a.
  assert.deepEqual(hint('150', '2026-03-10', { excludeId: 'b' }), { tone: 'ok', text: 'Up 50 mi since 2026-01-10' });
  // Editing b to 350 is higher than the later reading c (300), so it still warns.
  assert.equal(hint('350', '2026-03-10', { excludeId: 'b' }).tone, 'warn');
});

test('warn exactly when checkMeterOrder fails across a grid of candidates', () => {
  const dates = ['2026-01-01', '2026-01-10', '2026-02-15', '2026-03-10', '2026-04-20', '2026-05-10', '2026-06-01'];
  const values = [50, 100, 150, 200, 250, 300, 350];
  let warns = 0;
  let oks = 0;
  for (const date of dates) {
    for (const value of values) {
      const candidate = { date, value };
      const expectWarn = !checkMeterOrder(candidate, obs).ok;
      const h = meterHint({ text: String(value), date, observations: obs, meter: 'odometer', unit: 'mi' });
      assert.notEqual(h, null, `hint for ${date} ${value}`);
      assert.equal(h.tone === 'warn', expectWarn, `${date} ${value}`);
      if (expectWarn) warns += 1; else oks += 1;
    }
  }
  assert.ok(warns > 0 && oks > 0);
});

test('suggestedReading returns the latest value only for entries dated on or after it', () => {
  assert.equal(suggestedReading([], '2026-04-01'), null);
  assert.equal(suggestedReading(obs, null), null);
  assert.equal(suggestedReading(obs, '2026-02-01'), null);
  assert.equal(suggestedReading(obs, '2026-05-10'), 300);
  assert.equal(suggestedReading(obs, '2026-06-01'), 300);
  assert.equal(formatWhole(suggestedReading(obs, '2026-06-01')), '300');
});

test('suggestedReading skips the record being edited', () => {
  assert.equal(suggestedReading(obs, '2026-06-01', 'c'), 200);
  // Excluding c leaves b (200, 2026-03-10) as the latest; an entry on 2026-04-01 is after it.
  assert.equal(suggestedReading(obs, '2026-04-01', 'c'), 200);
  // Excluding b leaves c (300, 2026-05-10) as the latest; an entry on 2026-04-01 is before it.
  assert.equal(suggestedReading(obs, '2026-04-01', 'b'), null);
  assert.equal(suggestedReading(obs, '2026-06-01', 'b'), 300);
});

test('suggestedReading breaks same-day ties by highest value', () => {
  const sameDay = [
    { source: 'reading', id: 'x', date: '2026-05-10', value: 300 },
    { source: 'service', id: 'y', date: '2026-05-10', value: 310 },
  ];
  assert.equal(suggestedReading(sameDay, '2026-05-10'), 310);
});
