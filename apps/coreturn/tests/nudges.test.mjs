import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf, gap, momentOf, plus } from '../src/logic/day.ts';
import { LINES, sayLine } from '../src/logic/nudge-lines.ts';
import { BLANK, readRecall, settle, usualHour, visited } from '../src/logic/recall.ts';
import { AHEAD, planNudges, SILENT_AFTER } from '../src/logic/nudges.ts';
import { USUAL } from '../src/logic/prefs.ts';
import { EMPTY_SHOP, handOver, saveCore } from '../src/logic/shop.ts';
import { busyShop, draft, must, TODAY, twoSuppliers } from './support/shop.mjs';

const noon = momentOf(TODAY, 12);
const plan = (over = {}) =>
  planNudges({
    shop: busyShop(),
    prefs: USUAL,
    now: noon,
    lastVisit: noon,
    usualHour: null,
    ignored: 0,
    past: [],
    ...over,
  });
const only = (kind) => ({
  ...USUAL,
  nudges: { window: false, van: false, credit: false, [kind]: true },
});

test('nothing to say, nothing planned', () => {
  assert.deepEqual(plan({ shop: EMPTY_SHOP }), []);
  assert.deepEqual(
    plan({ prefs: { ...USUAL, nudges: { window: false, van: false, credit: false } } }),
    [],
  );
});

test('at most three ahead, one a day, spaced out, never tomorrow for small things', () => {
  const all = plan();
  assert.ok(all.length > 1 && all.length <= AHEAD);
  assert.equal(new Set(all.map((n) => n.day)).size, all.length);
  for (let i = 1; i < all.length; i += 1) assert.ok(gap(all[i - 1].day, all[i].day) >= 2);
  for (const n of all) assert.ok(gap(TODAY, n.day) >= (n.kind === 'window' ? 1 : 2));
});

test('the gap grows with every nudge that stays unanswered', () => {
  const shop = must(
    Array.from({ length: 6 }).reduce(
      (r, _, i) =>
        saveCore(
          must(r),
          draft({ id: `c${i}`, charge: 1000 + i, returnBy: plus(TODAY, 30) }),
          'job',
          TODAY,
        ),
      { ok: true, shop: twoSuppliers() },
    ),
  );
  const prefs = { ...only('window'), warnDays: 30 };
  const days = plan({ shop, prefs }).map((n) => gap(TODAY, n.day));
  // The third is the word shortly before the end, which waits for no gap.
  assert.deepEqual(days, [1, 5, 29]);
  const tired = plan({
    shop,
    prefs,
    ignored: 2,
    past: [{ kind: 'window', subject: 'zz', line: 0, day: TODAY }],
  });
  assert.equal(gap(TODAY, tired[0].day), 6);
});

test('three weeks after the last visit only what has a date still speaks', () => {
  const lastVisit = momentOf(plus(TODAY, -SILENT_AFTER), 9);
  assert.deepEqual(plan({ lastVisit, prefs: only('van') }), []);
  for (const n of plan({ prefs: only('van') })) assert.ok(gap(TODAY, n.day) <= SILENT_AFTER);
  // A credit that was asked about already is not asked about again in the silence.
  const credits = plan({ prefs: only('credit') });
  assert.equal(credits.filter((n) => gap(TODAY, n.day) > SILENT_AFTER).length, 0);
});

test('every window gets its word before it ends, also when the app is never opened again', () => {
  for (const window of [14, 30, 45, 60, 90])
    for (const warnDays of [3, 7, 14]) {
      const end = plus(TODAY, window);
      const s = must(
        saveCore(twoSuppliers(), draft({ bought: TODAY, returnBy: end }), 'job', TODAY),
      );
      const all = plan({ shop: s, prefs: { ...USUAL, warnDays } });
      const left = all.map((n) => gap(n.day, end));
      const name = `${window} days, warning ${warnDays}: ${left}`;
      assert.ok(all.length >= 1 && all.length <= AHEAD, name);
      assert.ok(
        left.every((n) => n >= 0 && n <= warnDays),
        name,
      );
      assert.ok(left.at(-1) >= 1 && left.at(-1) <= 2, name);
      assert.equal(new Set(left).size, left.length, name);
      assert.ok(
        all.every((n) => new Date(n.at).getHours() === 8),
        name,
      );
    }
});

test('a credit that comes due after three weeks is still asked about', () => {
  const s = must(
    handOver(must(saveCore(twoSuppliers(), draft(), 'van', TODAY)), ['alt'], TODAY, '', TODAY),
  );
  const all = plan({ shop: s, prefs: { ...USUAL, creditDays: 30 } });
  assert.deepEqual(
    all.map((n) => [n.kind, gap(TODAY, n.day)]),
    [['credit', 30]],
  );
});

test('small things never crowd out the nearest deadline', () => {
  let s = busyShop();
  s = { ...s, cores: s.cores.filter((c) => c.id !== 'alt') };
  s = must(saveCore(s, draft({ id: 'far', returnBy: plus(TODAY, 60) }), 'job', TODAY));
  s = must(saveCore(s, draft({ id: 'near', returnBy: plus(TODAY, 45) }), 'job', TODAY));
  const all = plan({ shop: s, ignored: 4 });
  assert.equal(all.length, AHEAD);
  assert.ok(all.some((n) => n.kind === 'window' && n.subject === 'near'));
  assert.equal(new Set(all.map((n) => n.day)).size, AHEAD);
});

test('the last word comes even if the part was named days ago, but not twice', () => {
  const s = must(saveCore(twoSuppliers(), draft({ returnBy: plus(TODAY, 4) }), 'job', TODAY));
  const told = (day) => [{ kind: 'window', subject: 'alt', line: 0, day }];
  const again = plan({ shop: s, prefs: only('window'), past: told(plus(TODAY, -2)), ignored: 3 });
  assert.deepEqual(
    again.map((n) => gap(TODAY, n.day)),
    [3],
  );
  const tomorrow = must(
    saveCore(twoSuppliers(), draft({ returnBy: plus(TODAY, 1) }), 'job', TODAY),
  );
  assert.deepEqual(plan({ shop: tomorrow, prefs: only('window'), past: told(TODAY) }), []);
  assert.deepEqual(
    plan({ shop: tomorrow, prefs: only('window') }).map((n) => gap(TODAY, n.day)),
    [1],
  );
});

test('a core whose window is over does not count as money riding along', () => {
  const s = busyShop();
  const north = plan({ shop: s, prefs: only('van') }).filter((n) => n.subject === 'north');
  assert.deepEqual(north, []);
  // Two in the van, one runs out before the nudge comes.
  const two = must(
    saveCore(s, draft({ id: 'ok', charge: 1000, returnBy: plus(TODAY, 40) }), 'van', TODAY),
  );
  const n = plan({ shop: two, prefs: only('van') }).find((x) => x.subject === 'north');
  assert.match(`${n.title} ${n.body}`, /\$10\.00/);
  assert.match(`${n.title} ${n.body}`, /1 core\b/);
});

test('never outside 8:00 to 20:00, whatever the owner is used to', () => {
  const hour = (over) => plan(over).map((n) => new Date(n.at).getHours());
  assert.ok(hour().every((h) => h === 8));
  assert.ok(hour({ usualHour: 23 }).every((h) => h === 20));
  assert.ok(hour({ usualHour: 4 }).every((h) => h === 8));
  assert.ok(hour({ prefs: { ...USUAL, hour: 16 }, usualHour: 9 }).every((h) => h === 16));
  for (const n of plan()) assert.equal(dayOf(new Date(n.at)), n.day);
});

test('a window nudge counts to its own day and never comes after the window', () => {
  const s = must(saveCore(twoSuppliers(), draft({ returnBy: '2026-12-31' }), 'job', TODAY));
  const [first, ...rest] = plan({ shop: s, prefs: only('window') });
  assert.equal(first.day, '2026-12-26');
  assert.match(`${first.title} ${first.body}`, /31 Dec|in 5 days/);
  // Then only the last word, the day before the end.
  assert.deepEqual(
    rest.map((n) => n.day),
    ['2026-12-30'],
  );
  const over = must(
    saveCore(twoSuppliers(), draft({ bought: '2026-11-01', returnBy: '2026-12-01' }), 'job', TODAY),
  );
  assert.deepEqual(plan({ shop: over, prefs: only('window') }), []);
});

test('a window outside the warning period waits until it is inside', () => {
  const s = must(saveCore(twoSuppliers(), draft({ returnBy: '2027-01-10' }), 'job', TODAY));
  assert.equal(plan({ shop: s, prefs: only('window') })[0].day, '2027-01-03');
});

test('cores riding along are counted per supplier, after four days', () => {
  const [first] = plan({ prefs: only('van') });
  assert.equal(first.subject, 'mill');
  assert.ok(gap('2026-12-22', first.day) >= 4);
  const fresh = must(saveCore(twoSuppliers(), draft(), 'van', TODAY));
  assert.equal(plan({ shop: fresh, prefs: only('van') })[0].day, plus(TODAY, 4));
});

test('a credit is asked about once the waiting time is over', () => {
  const [first] = plan({ prefs: only('credit') });
  assert.equal(first.subject, 'rac');
  const fresh = must(handOver(busyShop(), ['sta'], TODAY, '', TODAY));
  const later = plan({
    shop: { ...fresh, cores: fresh.cores.filter((c) => c.id === 'sta') },
    prefs: only('credit'),
  });
  assert.equal(later[0].day, plus(TODAY, USUAL.creditDays));
});

test('what is dealt with is not mentioned any more', () => {
  const done = must(handOver(busyShop(), ['sta', 'cal'], TODAY, '', TODAY));
  assert.deepEqual(plan({ shop: done, prefs: only('van') }), []);
});

test('the same line never comes twice running, also after a restart', () => {
  const past = [];
  let last = null;
  let now = noon;
  for (let i = 0; i < 20; i += 1) {
    const shop = {
      ...twoSuppliers(),
      cores: [{ ...busyShop().cores[1], id: `c${i}`, returnBy: plus(dayOf(new Date(now)), 5) }],
    };
    const [n] = planNudges({
      shop,
      prefs: only('window'),
      now,
      lastVisit: now,
      usualHour: null,
      ignored: 0,
      past,
    });
    assert.notEqual(n.line, last);
    last = n.line;
    past.push({ kind: n.kind, subject: n.subject, line: n.line, day: n.day });
    now = momentOf(plus(n.day, 3), 9);
  }
});

const values = {
  part: 'Alternator',
  supplier: 'Northside Parts',
  sum: '$45.00',
  left: 'in 3 days',
  date: '31 Dec',
  since: '18 Dec',
  cores: '2 cores',
  days: '9 days',
};

test('every kind has its own pool of lines, none of them empty talk', () => {
  const banned =
    /!|miss you|come back|streak|hurry|don'?t forget|last chance|urgent|ready for|\p{Extended_Pictographic}/iu;
  const seen = new Set();
  for (const [kind, pool] of Object.entries(LINES)) {
    assert.ok(pool.length >= 6, kind);
    for (const line of pool) {
      const { title, body } = sayLine(line, values);
      assert.doesNotMatch(title + body, /[{}]/, title);
      assert.doesNotMatch(`${title} ${body}`, banned, title);
      assert.ok(title.length <= 50, `${title.length}: ${title}`);
      assert.ok(body.length <= 120, `${body.length}: ${body}`);
      assert.ok(
        /Alternator|alternator|Northside|\$45|cores/.test(title + body),
        `says nothing of the owner's: ${title}`,
      );
      assert.equal(seen.has(line.title), false, line.title);
      seen.add(line.title);
    }
  }
});

test('lines read right for one core and for an acronym', () => {
  for (const pool of Object.values(LINES))
    for (const line of pool) {
      const { title, body } = sayLine(line, {
        ...values,
        part: 'A/C compressor',
        cores: '1 core',
        days: '1 day',
      });
      assert.doesNotMatch(
        `${title} ${body}`,
        /a\/C|1 cores|1 core are|1 days|\bthey\b|those/,
        `${title} / ${body}`,
      );
      assert.match(title, /^[A-Z0-9$]/);
      assert.match(body, /^[A-Z0-9$]/);
    }
});

test('opening the app soon after a nudge clears the slate, staying away adds up', () => {
  const at = momentOf('2026-12-27', 8);
  const waiting = [
    { kind: 'van', subject: 'north', line: 0, day: '2026-12-27', at },
    { kind: 'credit', subject: 'rac', line: 0, day: '2027-01-04', at: momentOf('2027-01-04', 8) },
  ];
  const start = { ...BLANK, answer: 'yes', lastVisit: noon, waiting };
  const soon = visited(start, at + 3_600_000);
  assert.equal(soon.ignored, 0);
  assert.equal(soon.past.length, 1);
  assert.equal(soon.waiting.length, 1);
  const late = visited(start, momentOf('2027-01-10', 9));
  assert.equal(late.ignored, 2);
  assert.equal(late.past.length, 2);
  assert.equal(settle(start, noon), start);
});

test('the usual hour comes from visits, and a broken memory is a blank one that stays silent', () => {
  assert.equal(usualHour([]), null);
  assert.equal(usualHour([7, 17, 17]), null, 'too few visits to call it a habit');
  assert.equal(usualHour([7, 17, 17, 18, 17]), 17);
  assert.deepEqual(readRecall('{'), { ...BLANK, answer: 'no' });
  assert.deepEqual(readRecall(null), BLANK);
  const kept = { ...BLANK, answer: 'yes', lastVisit: noon, hours: [8, 9] };
  assert.deepEqual(readRecall(JSON.stringify(kept)), kept);
  assert.equal(readRecall(JSON.stringify({ ...kept, ignored: -1 })).answer, 'no');
});
