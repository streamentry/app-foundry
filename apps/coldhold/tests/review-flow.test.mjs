import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildReading, classify, defaultRecheckOf, isOut, recheckDueAt, RECHECK_MINUTES } from '../src/domain/readings.ts';
import { STARTER_ACTIONS } from '../src/domain/corrective.ts';
import { prefillRecord } from '../src/domain/prefill.ts';
import { applySuggestion, DEFAULT_INTERVAL_HOURS, hasLimits, LIMIT_SUGGESTIONS, makeUnit } from '../src/domain/units.ts';
import { parseTempInput } from '../src/domain/temperature.ts';
import { UserError } from '../src/domain/messages.ts';

const NOW = Date.UTC(2026, 11, 13, 15, 0, 0);

for (const scale of ['F', 'C']) {
  /**
   * App Review notes: Add fridge, name it, tap the max-limit suggestion, open it from the board, type a temperature on the keypad
   * and save; then type a value above the limit to see the corrective action and the recheck reminder offer.
   */
  test(`the review-notes flow works from an empty install in °${scale}`, () => {
    // Add fridge: the form starts with kind cold, no limits and the default interval. Only the name is typed and one chip tapped.
    const chip = LIMIT_SUGGESTIONS[0];
    const { min, max } = applySuggestion(chip, scale);
    assert.equal(min, null);
    assert.equal(max, 50);
    const unit = makeUnit({ id: 'u1', name: 'Walk-in', kind: chip.kind, minTenths: min, maxTenths: max, intervalHours: DEFAULT_INTERVAL_HOURS });
    assert.equal(hasLimits(unit), true);

    // Record: starts empty, no preset action, initials empty on a fresh install.
    assert.deepEqual(prefillRecord({}, scale), { text: '', actionIndex: null });
    const inRange = parseTempInput(scale === 'F' ? '38' : '3', scale);
    assert.equal(classify(inRange, unit.minTenths, unit.maxTenths), 'ok');

    // Saving with initials left empty is refused with a message the banner shows (the button is no longer dimmed without a reason).
    assert.throws(() => buildReading({ id: 'r0', unit, tenths: inRange, initials: '', now: NOW }), (e) => e instanceof UserError && /initials/.test(e.message));
    const ok = buildReading({ id: 'r1', unit, tenths: inRange, initials: 'ab', now: NOW });
    assert.equal(ok.initials, 'AB');
    assert.equal(ok.status, 'ok');
    assert.equal(defaultRecheckOf(ok), null);

    // A value above the limit needs a corrective action, which the seeded starter list provides.
    const hot = parseTempInput(scale === 'F' ? '50' : '10', scale);
    assert.equal(isOut(classify(hot, unit.minTenths, unit.maxTenths)), true);
    assert.throws(() => buildReading({ id: 'r2', unit, tenths: hot, initials: 'AB', now: NOW }), (e) => e instanceof UserError && /what you did/.test(e.message));
    assert.ok(STARTER_ACTIONS.length > 0);
    const out = buildReading({ id: 'r2', unit, tenths: hot, initials: 'AB', now: NOW, action: STARTER_ACTIONS[0] });
    assert.equal(out.status, 'high');
    // The recheck prompt follows; the reminder is due RECHECK_MINUTES later and the next reading links as the recheck.
    assert.equal(recheckDueAt(out), NOW + RECHECK_MINUTES * 60_000);
    assert.equal(defaultRecheckOf(out), 'r2');
    assert.equal(buildReading({ id: 'r3', unit, tenths: inRange, initials: 'AB', now: NOW + 1, recheckOf: 'r2' }).recheckOf, 'r2');
  });
}

test('a unit without limits cannot record, and says so', () => {
  const unit = makeUnit({ id: 'u2', name: 'Walk-in', kind: 'cold', minTenths: null, maxTenths: null, intervalHours: 4 });
  assert.equal(hasLimits(unit), false);
  assert.throws(() => buildReading({ id: 'r', unit, tenths: 30, initials: 'AB', now: NOW }), UserError);
});
