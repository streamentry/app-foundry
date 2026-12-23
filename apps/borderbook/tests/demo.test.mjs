import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { demoRecords } from '../src/demoData.ts';

const TODAYS = ['2027-03-15', '2027-01-03', '2027-08-30'];

for (const today of TODAYS) {
  test(`demo records are valid and restore cleanly on ${today}`, () => {
    const demo = demoRecords(today);
    const restored = d.parseBackup(JSON.stringify(d.makeBackup(demo, new Date('2027-01-01T12:00:00Z'))));
    assert.equal(restored.trips.length, demo.trips.length);
    assert.equal(restored.rules.length, demo.rules.length);
    assert.equal(restored.entries.length, demo.entries.length);
  });

  test(`real trips never overlap in the same place on ${today}`, () => {
    const real = demoRecords(today).trips.filter((t) => !t.planned);
    for (const t of real) {
      const others = real.filter((o) => o.id !== t.id);
      assert.equal(d.findTripConflict(t, others), null, `${t.id} overlaps`);
    }
  });

  test(`rule states read NEAR for Schengen and WITHIN elsewhere on ${today}`, () => {
    const { rules, trips, settings } = demoRecords(today);
    const summaries = d.summarizeRules(rules, trips, today, settings.nearDays);
    const schengen = summaries.find((s) => s.rule.name === 'Europe 90 in 180');
    assert.ok(schengen, 'Schengen rule present');
    assert.equal(schengen.state, 'NEAR');
    assert.ok(schengen.used >= 78 && schengen.used <= 85, `Schengen used ${schengen.used}`);
    for (const s of summaries.filter((x) => x !== schengen)) {
      assert.equal(s.state, 'WITHIN', `${s.rule.name} should be WITHIN`);
    }
  });

  test(`exactly one planned trip ahead and one open trip on ${today}`, () => {
    const { trips } = demoRecords(today);
    const planned = trips.filter((t) => t.planned);
    assert.equal(planned.length, 1);
    assert.ok(planned[0].entry > today, 'planned trip starts after today');
    assert.equal(trips.filter((t) => t.exit === null).length, 1);
  });
}
