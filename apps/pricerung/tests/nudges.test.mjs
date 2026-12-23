import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planNudge, settleNudges, EMPTY_LOG, LINES, DEFAULT_NUDGES, onReminderTap } from '../src/domain/nudges.ts';

const DAY = 86_400_000;
const at = (d, h = 10) => new Date(2026, 11, d, h).getTime();
const quote = (id, when) => ({ id, supplier: `S${id}`, priceMinor: 100 * Number(id), pack: { count: 1, size: 10, unit: 'lb' }, yieldPct: 100, at: when, history: [] });
const book = (quotes) => ({ items: [{ id: 'i', name: 'Butter', dim: 'weight', basis: 'lb', need: null, serving: null, quotes, createdAt: 0 }] });
const prefs = { ...DEFAULT_NUDGES, stale: true, close: true, hour: 10 };
const plan = (o = {}) => planNudge({ book: book([quote('1', at(1)), quote('2', at(1))]), prefs, now: at(2), lastOpenAt: at(2), history: [], ignored: 0, staleDays: 14, ...o });

test('off by default, silent with nothing to compare', () => {
  assert.equal(plan({ prefs: DEFAULT_NUDGES }), null);
  assert.equal(plan({ book: { items: [] } }), null);
  assert.equal(plan({ book: book([quote('1', at(1))]) }), null);
});

test('fires when the winning price goes stale, at the chosen hour, outside quiet hours', () => {
  const n = plan();
  assert.equal(n.kind, 'stale');
  assert.equal(new Date(n.at).getHours(), 10);
  assert.ok(n.at >= at(1) + 14 * DAY);
  for (const hour of [2, 23]) { const h = new Date(plan({ prefs: { ...prefs, hour } }).at).getHours(); assert.ok(h >= 8 && h < 21, String(h)); }
});

test('at least three days apart; two ignored stop it; three quiet weeks stop it', () => {
  const last = { kind: 'stale', line: 0, at: at(20) };
  const n = plan({ now: at(20), lastOpenAt: at(20), history: [last] });
  assert.ok(n.at - last.at >= 3 * DAY);
  assert.equal(plan({ ignored: 2 }), null);
  assert.equal(plan({ lastOpenAt: at(2) - 60 * DAY }), null);
});

test('never repeats a line twice in a row and names the item', () => {
  let history = [];
  let prev = null;
  for (let i = 0; i < 20; i++) {
    const n = plan({ history });
    assert.notEqual(n.line, prev);
    assert.match(n.title + n.body, /Butter/);
    prev = n.line; history = [{ kind: n.kind, line: n.line, at: at(2) - 10 * DAY }];
  }
});

test('line banks: six or more each, no banned phrases', () => {
  for (const bank of Object.values(LINES)) {
    assert.ok(bank.length >= 6);
    for (const l of bank) assert.doesNotMatch(l.title + l.body, /miss you|ready to|level up|don't forget|hurry|!|🚀|✨/i);
  }
});

test('a near tie is worth a second look only when truly close', () => {
  const two = (a, b) => book([{ ...quote('1', at(2)), priceMinor: a }, { ...quote('2', at(2)), priceMinor: b }]);
  assert.equal(plan({ book: two(1000, 1010) }).kind, 'close');
  assert.equal(plan({ book: two(1000, 1500) }).kind, 'stale');
  assert.equal(plan({ prefs: { ...prefs, close: false }, book: two(1000, 1010) }).kind, 'stale');
});

test('settling: seen resets the count, two late visits pause it, a later visit starts afresh', () => {
  const planned = (when) => ({ kind: 'stale', line: 1, at: when, itemId: 'i', title: 't', body: 'b' });
  const seen = settleNudges({ ...EMPTY_LOG, planned: planned(at(5)), ignored: 1 }, at(5) + 3_600_000);
  assert.equal(seen.ignored, 0);
  assert.equal(seen.history.length, 1);
  const one = settleNudges({ ...EMPTY_LOG, planned: planned(at(5)) }, at(8));
  const two = settleNudges({ ...one, planned: planned(at(9)) }, at(12));
  assert.equal(two.ignored, 2);
  assert.equal(plan({ ignored: two.ignored }), null);
  assert.equal(settleNudges(two, at(9) + 20 * DAY).ignored, 0);
  const pending = settleNudges({ ...EMPTY_LOG, planned: planned(at(20)) }, at(8));
  assert.deepEqual([pending.history.length, pending.planned], [0, null]);
});

test('a near tie needs two different suppliers and a real difference', () => {
  const pair = (s2, price) => book([quote('1', at(2)), { ...quote('1', at(2)), id: 'z', supplier: s2, priceMinor: price }]);
  const only = { ...prefs, stale: false };
  assert.equal(plan({ prefs: only, book: pair('S1', 101) }), null);
  assert.equal(plan({ prefs: only, book: pair('S9', 100) }), null);
  assert.equal(plan({ prefs: only, book: pair('S9', 102) }), null);
  assert.equal(plan({ prefs: only, book: pair('S9', 101) }).kind, 'close');
});

test('one item cannot hold every nudge: the same one waits two weeks', () => {
  const items = [
    { ...book([quote('1', at(1) - 20 * DAY), quote('2', at(1) - 20 * DAY)]).items[0], id: 'old', name: 'Old' },
    { ...book([{ ...quote('1', at(1)), priceMinor: 1000 }, { ...quote('2', at(1)), priceMinor: 1010 }]).items[0], id: 'tie', name: 'Tie' },
  ];
  let history = [];
  let now = at(6);
  const seen = [];
  for (let i = 0; i < 6; i++) {
    const n = plan({ book: { items }, now, lastOpenAt: now, history });
    seen.push(n);
    history = [...history, { kind: n.kind, line: n.line, at: n.at, itemId: n.itemId }];
    now = n.at + 3_600_000;
  }
  assert.ok(seen.some((n) => n.kind === 'close') && seen.some((n) => n.itemId === 'old'));
  for (const [i, a] of seen.entries()) for (const b of seen.slice(i + 1)) if (a.kind === b.kind && a.itemId === b.itemId) assert.ok(b.at - a.at >= 14 * DAY);
});

test('names are copied into a line exactly', () => {
  for (const name of ['Value $$ beef', "Beef $' x", '{best} oil']) {
    const b = book([quote('1', at(1)), quote('2', at(1))]);
    assert.equal(plan({ book: { items: [{ ...b.items[0], name }] } }).title, `${name}: still cheapest?`);
  }
});

test('many old prices do not crowd out a near tie', () => {
  const old = Array.from({ length: 30 }, (_, n) => ({ ...book([quote('1', at(1) - 40 * DAY), quote('2', at(1) - 40 * DAY)]).items[0], id: `o${n}` }));
  const tie = { ...book([{ ...quote('1', at(5)), priceMinor: 1000 }, { ...quote('2', at(5)), priceMinor: 1010 }]).items[0], id: 'tie' };
  const first = plan({ book: { items: [...old, tie] }, now: at(8), lastOpenAt: at(8) });
  assert.equal(first.kind, 'stale');
  const now = first.at + 3_600_000;
  assert.equal(plan({ book: { items: [...old, tie] }, now, lastOpenAt: now, history: [first] }).itemId, 'tie');
});

test('opening the app every day does not push a due reminder away for ever', () => {
  const old = book([quote('1', at(1) - 60 * DAY), { ...quote('1', at(1) - 60 * DAY), id: '2', supplier: 'S2', priceMinor: 101 }]);
  for (const hour of [7, 9, 11, 21]) {
    let log = EMPTY_LOG;
    for (let day = 1; day <= 60; day++) {
      const now = at(day, hour);
      const pending = log.planned;
      log = settleNudges(log, now);
      log = { ...log, planned: plan({ book: old, now, lastOpenAt: now, history: log.history, ignored: log.ignored, pending }) };
    }
    assert.ok(log.history.length >= 4, `${hour}:00 gave ${log.history.length}`);
    for (const [i, h] of log.history.entries()) if (i > 0) assert.ok(h.at - log.history[i - 1].at >= 3 * DAY);
  }
});

test('a pending reminder is dropped once it is no longer true, or the hour changes', () => {
  const b = book([quote('1', at(1) - 60 * DAY), quote('2', at(1) - 60 * DAY)]);
  const pending = plan({ book: b, now: at(2, 11), lastOpenAt: at(2, 11) });
  const later = { now: at(3, 11), lastOpenAt: at(3, 11), pending };
  assert.equal(plan({ ...later, book: b }).at, pending.at);
  assert.equal(new Date(plan({ ...later, book: b, prefs: { ...prefs, hour: 15 } }).at).getHours(), 15);
  assert.ok(plan({ ...later, book: book([quote('1', at(3, 11)), quote('2', at(3, 11))]) }).at >= at(3, 11) + 14 * DAY);
  assert.equal(plan({ ...later, book: { items: [] } }), null);
  assert.equal(plan({ ...later, book: b, prefs: DEFAULT_NUDGES }), null);
});

test('a pending reminder never holds back one that is due sooner', () => {
  const old = book([{ ...quote('1', at(1)), priceMinor: 1000 }, { ...quote('2', at(1)), priceMinor: 1500 }]).items[0];
  const tie = { ...book([{ ...quote('1', at(2)), priceMinor: 1000 }, { ...quote('2', at(2)), priceMinor: 1010 }]).items[0], id: 'tie' };
  const pending = plan({ book: { items: [old] }, now: at(1), lastOpenAt: at(1) });
  const open = { now: at(2), lastOpenAt: at(2), pending };
  assert.equal(plan({ ...open, book: { items: [old, tie] } }).itemId, 'tie');
  assert.ok(plan({ ...open, book: { items: [old] }, staleDays: 7 }).at < pending.at);
});

test('a long item name does not push the question off the banner', () => {
  const b = book([quote('1', at(1)), quote('2', at(1))]);
  const title = (name) => plan({ book: { items: [{ ...b.items[0], name }] } }).title;
  assert.equal(title('Chicken thighs, boneless skinless jumbo'), 'Chicken thighs: still cheapest?');
  assert.equal(title('Extra virgin olive oil from Crete'), 'Extra virgin olive oil…: still cheapest?');
  assert.equal(title('Mozzarella low moisture'), 'Mozzarella low moisture: still cheapest?');
  assert.equal(title('Beef, ground chuck 80/20 fresh'), 'Beef, ground chuck…: still cheapest?', 'a bare category does not say which item');
  assert.equal(title('Bánhmìbaguettefrozenparbakedlarge'), 'Bánhmìbaguettefrozenpar…: still cheapest?');
});

test('a tapped reminder never stacks on a form or opens the same item twice', () => {
  assert.equal(onReminderTap('/', 'a'), 'open');
  assert.equal(onReminderTap('/item/b', 'a'), 'open');
  assert.equal(onReminderTap('/item/a', 'a'), 'stay');
  assert.equal(onReminderTap('/item-form', 'a'), 'ask');
  assert.equal(onReminderTap('/price-form', 'a'), 'ask');
});

test('a reminder with a shortened name gives the full one in its text', () => {
  const body = (name, line) => {
    const named = { items: [{ ...book([quote('1', at(1)), quote('2', at(1))]).items[0], name }] };
    const history = line === 0 ? [] : [{ kind: 'stale', line: line - 1, at: at(1), itemId: 'other' }];
    return plan({ book: named, prefs: { ...prefs, close: false }, history }).body;
  };
  const long = 'Chicken thighs, boneless skinless jumbo';
  for (let line = 0; line < LINES.stale.length; line++) assert.equal(body(long, line).split(long).length, 2, `line ${line} names it once`);
  assert.ok(!body('Butter', 0).includes('Butter'), 'a short name is already in the title');
});

test('a reminder that fell due while the app was open is planned again, not counted as sent or ignored', () => {
  const due = plan();
  const now = due.at + 1000;
  const held = settleNudges({ planned: due, history: [], ignored: 1 }, now, true);
  assert.deepEqual(held, { planned: null, history: [], ignored: 1 });
  const next = plan({ now, lastOpenAt: due.at, history: held.history, ignored: held.ignored, pending: due });
  assert.equal(next.at, due.at + 2 * DAY, 'the usual hour, once a full day has passed');
  assert.equal(settleNudges({ ...held, planned: next }, next.at + 2 * DAY).ignored, 2, 'one that was shown and left still counts');
});

test('a long supplier name never pushes the item off the banner', () => {
  const [item] = book([quote('1', at(1)), quote('2', at(1))]).items;
  const named = { ...item, name: 'Eggs', quotes: item.quotes.map((q, i) => ({ ...q, priceMinor: 1000 + 10 * i, supplier: ['Sysco', 'Restaurant Depot Wholesale Club'][i] })) };
  for (const kind of ['stale', 'close']) {
    for (let line = 0; line < LINES[kind].length; line++) {
      const history = line === 0 ? [] : [{ kind, line: line - 1, at: at(1), itemId: 'other' }];
      const only = { ...prefs, stale: kind === 'stale', close: kind === 'close' };
      const n = plan({ book: { items: [named] }, prefs: only, history });
      assert.equal(n.line, line);
      const seen = n.title.includes('Eggs') ? n.title : n.body;
      assert.ok(seen.indexOf('Eggs') < 20, `${kind} ${line}: "${n.title}" names the item early`);
      assert.ok(!n.title.includes('Depot'), `${kind} ${line}: "${n.title}" leaves suppliers to the text`);
    }
  }
});
