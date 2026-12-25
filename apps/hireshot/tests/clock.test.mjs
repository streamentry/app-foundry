/** Clock changes, in a zone that has them. Each test file is a process of its own, so this does not reach the others. */
process.env.TZ = 'Europe/Berlin';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const T = await import('../src/core/time.ts');
const { reportHtml, reportOf } = await import('../src/core/report.ts');
const { finishOut, shoot } = await import('../src/core/hire.ts');
const { fresh, must, shotFor } = await import('./support/hires.mjs');

test('the usual return time is five in the afternoon of the next calendar day, also when a day has 25 hours', () => {
  const next = (...parts) => T.plainStamp(T.nextAfternoon(new Date(...parts).getTime()));
  assert.equal(next(2026, 9, 25, 0, 30), '2026-10-26 17:00', 'the clocks go back at three');
  assert.equal(
    next(2026, 2, 28, 23, 30),
    '2026-03-29 17:00',
    'the clocks go forward in that night',
  );
  assert.equal(next(2026, 11, 31, 9, 0), '2027-01-01 17:00');
});

test('the report prints every time with the offset of its own day', () => {
  const summer = new Date(2026, 9, 24, 9, 0).getTime();
  const winter = new Date(2026, 9, 26, 9, 0).getTime();
  let h = fresh(1, 1, { outAt: summer });
  h = must(shoot(h, 'out', h.views[0].id, shotFor(h, { at: summer })));
  h = must(finishOut(h, summer));
  h = must(shoot(h, 'back', h.views[0].id, shotFor(h, { at: winter })));
  const r = reportOf(h, winter);
  assert.equal(r.pairs[0].out.text, '24 Oct 2026, 9:00 AM (UTC+02:00)');
  assert.equal(r.pairs[0].back.text, '26 Oct 2026, 9:00 AM (UTC+01:00)');
  const html = reportHtml(r, new Map());
  for (const [stamp] of html.matchAll(/\d{4}, \d+:\d\d [AP]M(?! \(UTC)/g))
    assert.fail(`${stamp} has no offset`);
  assert.doesNotMatch(r.foot, /all times .* in UTC/i);
});
