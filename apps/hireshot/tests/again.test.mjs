/** What the independent review of 2026-12-25 found, one test for each point that is logic. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inspectHire } from '../src/core/check.ts';
import { readSum, sumText } from '../src/core/coin.ts';
import * as H from '../src/core/hire.ts';
import { LINES } from '../src/core/lines.ts';
import { BLANK, onVisit, usualHour } from '../src/core/memory.ts';
import { planNudges } from '../src/core/nudge.ts';
import { reportOf } from '../src/core/report.ts';
import { USUAL } from '../src/core/settings.ts';
import { at, dayOf, plusDays } from '../src/core/time.ts';
import {
  away,
  fresh,
  HOUR,
  id,
  must,
  NOW,
  returned,
  shotFor,
  why,
  withOut,
} from './support/hires.mjs';

const TODAY = dayOf(NOW);
const LATER = NOW + 72 * HOUR;

test('every sum the app writes into a field reads back as the same sum', () => {
  const amounts = [
    ...Array(12000).keys(),
    ...Array.from({ length: 4000 }, (_, i) => i * 2500),
    9_999_999,
    10_000_000,
  ];
  for (const places of [0, 2, 3])
    for (const minor of amounts) {
      const text = sumText({ minor, mark: 'KWD', places });
      assert.deepEqual(readSum(text, places), { ok: true, minor }, `${text} with ${places} digits`);
    }
  assert.equal(readSum('1,250', 3).why, 'shape', 'a comma can still mean either');
});

test('the usual hour needs a few visits before it counts', () => {
  const first = onVisit(BLANK, NOW);
  assert.equal(usualHour(first.hours), null);
  assert.equal(usualHour([9, 9, 9, 9]), null);
  assert.equal(usualHour([9, 9, 9, 17, 17]), 9);
});

test('picked up in the morning and due tomorrow: the nudge comes later the same day', () => {
  const hire = away(1, 3, { dueAt: at(plusDays(TODAY, 1), 12) });
  const memory = onVisit(BLANK, NOW);
  const ask = { hires: [hire], settings: USUAL, now: NOW, lastVisit: NOW, ignored: 0, told: [] };
  const plan = (over) => planNudges({ ...ask, usualHour: usualHour(memory.hours), ...over });
  assert.deepEqual(
    plan().map((n) => n.at),
    [at(TODAY, 17)],
  );
  // Somebody who always opens the app at seven, or chose eight in the morning.
  assert.deepEqual(
    plan({ usualHour: 7 }).map((n) => n.at),
    [at(TODAY, 12)],
  );
  assert.deepEqual(
    plan({ settings: { ...USUAL, hour: 8 } }).map((n) => n.at),
    [at(TODAY, 12)],
  );
  assert.deepEqual(plan({ now: at(TODAY, 18), usualHour: 7 }), [], 'too late for a word today');
  const told = [{ kind: 'due', hire: hire.id, line: 0, day: TODAY }];
  assert.deepEqual(plan({ usualHour: 7, told }), [], 'said once already');
});

test('three weeks without a visit end every kind of nudge', () => {
  const ask = { settings: USUAL, now: NOW, lastVisit: NOW, usualHour: null, ignored: 0, told: [] };
  const due = (days) => away(days, 1, { dueAt: at(plusDays(TODAY, days), 12) });
  assert.equal(planNudges({ ...ask, hires: [due(22)] }).length, 1);
  assert.equal(planNudges({ ...ask, hires: [due(23)] }).length, 0);
});

test('nothing in the nudges promises that one touch is enough', () => {
  for (const { title, body } of Object.values(LINES).flat())
    assert.doesNotMatch(title + body, /one (touch|tap)/i);
});

test('a return reading needs its picture, so a reopened walk-round has none', () => {
  const h = away(1, 1);
  assert.equal(why(H.setReading(h, 'back', h.views[0].id, '12', NOW)), 'no-picture');
});

test('what is written or taken again after the first finish is marked as such, for good', () => {
  const h = withOut(fresh(1, 3));
  const early = must(H.setDamage(h, h.views[0].id, 'Dent', NOW));
  assert.equal(early.views[0].lateAt, null);
  const done = must(H.finishOut(early, NOW));
  const open = must(H.reopenOut(done));
  const [a, b, c] = open.views.map((v) => v.id);
  assert.equal(must(H.setDamage(open, a, 'Dent', LATER)).views[0].lateAt, null, 'nothing changed');
  let again = must(H.setDamage(open, a, 'Dent and scratch', LATER));
  again = must(H.shoot(again, 'out', b, shotFor(again, { at: LATER })));
  again = must(H.setReading(again, 'out', c, '88', LATER));
  again = must(H.addView(again, { id: id(77), name: 'Late one', kind: 'other' }, LATER));
  assert.deepEqual(
    again.views.map((v) => v.lateAt),
    [LATER, LATER, LATER, LATER],
  );
  again = must(H.shoot(again, 'out', id(77), shotFor(again, { at: LATER })));
  again = must(H.finishOut(again, LATER));
  assert.equal(again.outFirstAt, NOW);
  assert.deepEqual(inspectHire(JSON.parse(JSON.stringify(again))), again);

  const report = reportOf(again, LATER);
  for (const pair of report.pairs)
    assert.match(
      pair.late,
      /^Outgoing side changed 28 Dec 2026.*, after the walk-round was finished$/,
    );
  const walk = report.facts.find(([name]) => name === 'Walk-round')[1];
  assert.match(walk, /^Finished 25 Dec 2026.*, reopened, finished again 28 Dec 2026/);
  const plain = reportOf(done, LATER);
  assert.ok(plain.pairs.every((p) => p.late === ''));
  assert.match(
    plain.facts.find(([name]) => name === 'Walk-round')[1],
    /^Finished 25 Dec 2026[^,]*, 8:10 AM \(UTC[^)]*\)$/,
  );
});

test('a return that was finished again keeps the day it was first finished', () => {
  const again = must(H.finishBack(must(H.reopenBack(returned(NOW, 1, 1))), LATER));
  assert.equal(again.backFirstAt, NOW);
  assert.match(
    reportOf(again, LATER).facts.find(([n]) => n === 'Returned')[1],
    /^25 Dec 2026.*, reopened, finished again 28 Dec/,
  );
});

/** A small generator, so that a failure can be repeated. */
const dice = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
test('no order of steps makes a hire that its own inspector refuses', () => {
  for (let seed = 1; seed <= 400; seed += 1) {
    const roll = dice(seed);
    const pick = (list) => list[Math.floor(roll() * list.length)];
    let h = fresh(1, 3, roll() < 0.5 ? { deposit: { minor: 900, mark: '$', places: 2 } } : {});
    let next = 300;
    const trail = [];
    for (let step = 0; step < 60; step += 1) {
      const v = pick(h.views).id;
      const now = NOW + step * HOUR;
      const words = pick([null, '', ' x ', 'long '.repeat(9)]);
      const steps = {
        out: () => H.shoot(h, 'out', v, shotFor(h, { at: now })),
        back: () => H.shoot(h, 'back', v, shotFor(h, { at: now })),
        damage: () => H.setDamage(h, v, words, now),
        changed: () => H.setChanged(h, v, words),
        readOut: () => H.setReading(h, 'out', v, words ?? '7', now),
        readBack: () => H.setReading(h, 'back', v, '7', now),
        add: () => H.addView(h, { id: id((next += 1)), name: `N${next}`, kind: 'other' }, now),
        drop: () => H.dropView(h, v),
        skip: () => H.skip(h, v, pick(['dark', 'other']), pick(['', 'why'])),
        finishOut: () => H.finishOut(h, now),
        reopenOut: () => H.reopenOut(h),
        finishBack: () => H.finishBack(h, now),
        reopenBack: () => H.reopenBack(h),
        settle: () =>
          H.settle(
            h,
            pick([
              { kind: 'kept', at: now },
              { kind: 'refunded', minor: 900, at: now },
            ]),
          ),
        unsettle: () => H.unsettle(h),
        clear: () => (roll() < 0.2 ? H.clearPictures(h, now) : H.reopenOut(h)),
        amend: () => H.amend(h, { ...h, deposit: roll() < 0.5 ? null : h.deposit }),
      };
      const name = pick(Object.keys(steps));
      const result = steps[name]();
      if (!result.ok) continue;
      h = result.hire;
      trail.push(name);
      assert.deepEqual(
        inspectHire(JSON.parse(JSON.stringify(h))),
        h,
        `seed ${seed}: ${trail.join(' ')}`,
      );
    }
  }
});

test('a second touch on a button that has done its work does nothing', async () => {
  const { latch } = await import('../src/core/latch.ts');
  const once = latch();
  let saved = 0;
  assert.equal(
    once(() => false),
    false,
    'refused, so it may be tried again',
  );
  assert.equal(
    once(() => ((saved += 1), true)),
    true,
  );
  assert.equal(
    once(() => ((saved += 1), true)),
    false,
  );
  assert.equal(saved, 1);
  const inside = latch();
  inside(() => {
    inside(() => ((saved += 10), true));
    return true;
  });
  assert.equal(saved, 1, 'nor while the first is still running');
});

test('a ghost from a phone held the other way can be turned until it fills the frame', async () => {
  const { ghostBox } = await import('../src/core/size.ts');
  const frame = { width: 300, height: 400 };
  const flat = { width: 1600, height: 1200 };
  assert.deepEqual(ghostBox(frame, 0), { width: 300, height: 400, degrees: 0 });
  assert.deepEqual(ghostBox(frame, 1), { width: 400, height: 300, degrees: 90 });
  assert.deepEqual(ghostBox(frame, 2), { width: 400, height: 300, degrees: -90 });
  const box = ghostBox(frame, 1);
  assert.equal(box.width / box.height, flat.width / flat.height);
});

test('the app does not turn upside down on an iPad', () => {
  const { ios } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
  assert.equal(ios.requireFullScreen, true);
  const sides = ios.infoPlist['UISupportedInterfaceOrientations~ipad'];
  assert.equal(sides.length, 3);
  assert.ok(!sides.some((s) => /UpsideDown/.test(s)));
});

test('the listing is not built like the one of a sibling app', () => {
  const listing = readFileSync(new URL('../store.config.js', import.meta.url), 'utf8');
  const description = listing.match(/description:\s*([\s\S]*?),?\n\}\);/)[1];
  assert.doesNotMatch(description, /\\n[A-Z][A-Z ]{5,}\\n/, 'no headings in capitals');
  assert.doesNotMatch(listing, /WHAT IT DOES NOT DO|described in the next sentences/i);
});
