import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addStudyDay, buildQueue, cleanDeckName, deckToText, dueCount, editCard, grade, isDue, makeCard, parseBulk, parseDecks, streak,
} from '../src/domain.ts';

const TODAY = '2026-12-14';
const card = (id = 'a', front = 'hola', back = 'hello') => makeCard(id, front, back, TODAY);

test('a new card is due today and unseen; text is validated and tidied', () => {
  const c = card('a', '  hola  ', 'hello ');
  assert.equal(c.front, 'hola');
  assert.equal(isDue(c, TODAY), true);
  assert.equal(c.seen, false);
  assert.throws(() => makeCard('x', ' ', 'b', TODAY), RangeError);
  assert.throws(() => makeCard('x', 'a', 'b'.repeat(501), TODAY), RangeError);
  assert.throws(() => cleanDeckName('  '), RangeError);
  assert.equal(editCard(c, 'adiós', 'bye').back, 'bye');
});

test('good reviews space out 1, 3, then by ease', () => {
  let c = grade(card(), 'good', TODAY);
  assert.equal(c.interval, 1); assert.equal(c.due, '2026-12-15');
  c = grade(c, 'good', '2026-12-15');
  assert.equal(c.interval, 3); assert.equal(c.due, '2026-12-18');
  c = grade(c, 'good', '2026-12-18');
  assert.equal(c.interval, 8, '3 x 2.5 rounded');
  assert.equal(c.reps, 3);
});

test('easy jumps further and raises ease; again resets and is due today', () => {
  const easy = grade(card(), 'easy', TODAY);
  assert.equal(easy.interval, 3);
  assert.equal(easy.ease, 2.65);
  const failed = grade(grade(card(), 'good', TODAY), 'again', '2026-12-15');
  assert.equal(failed.reps, 0); assert.equal(failed.interval, 0);
  assert.equal(failed.due, '2026-12-15'); assert.equal(failed.lapses, 1);
  assert.ok(Math.abs(failed.ease - 2.3) < 1e-9);
});

test('ease never drops below 1.3 and intervals are capped at a year', () => {
  let c = card();
  for (let i = 0; i < 20; i++) c = grade(c, 'again', TODAY);
  assert.equal(c.ease, 1.3);
  let d = card(); let day = TODAY;
  for (let i = 0; i < 30; i++) { d = grade(d, 'easy', day); day = d.due; }
  assert.equal(d.interval, 365);
});

test('every good review moves the due date forward at least a day', () => {
  let c = { ...card(), reps: 5, interval: 1, ease: 1.3 };
  c = grade(c, 'good', TODAY);
  assert.ok(c.interval >= 2);
});

test('queue: reviews first (oldest due), then new cards up to the daily limit', () => {
  const old = { ...card('old'), seen: true, due: '2026-12-10', reps: 2, interval: 3 };
  const late = { ...card('late'), seen: true, due: '2026-12-13', reps: 1, interval: 1 };
  const future = { ...card('future'), seen: true, due: '2026-12-20' };
  const news = ['n1', 'n2', 'n3'].map((id) => card(id));
  const decks = [{ id: 'd', name: 'D', cards: [late, ...news, future, old] }];
  assert.deepEqual(buildQueue(decks, TODAY, 2).map((c) => c.id), ['old', 'late', 'n1', 'n2']);
  assert.deepEqual(dueCount(decks[0], TODAY), { review: 2, fresh: 3 });
  assert.equal(buildQueue(decks, TODAY, 0).length, 2);
});

test('bulk text: dash, semicolon and tab separators; bad lines are counted', () => {
  const r = parseBulk('hola - hello\nadios;bye\nperro\tdog\n\nnothing here\ncasa – house\n - missing');
  assert.deepEqual(r.pairs, [['hola', 'hello'], ['adios', 'bye'], ['perro', 'dog'], ['casa', 'house']]);
  assert.equal(r.skipped, 2);
});

test('deck text round-trips through the bulk parser', () => {
  const deck = { id: 'd', name: 'D', cards: [card('1', 'a b', 'c d'), card('2', 'x', 'y')] };
  assert.deepEqual(parseBulk(deckToText(deck)).pairs, [['a b', 'c d'], ['x', 'y']]);
});

test('streak counts consecutive days, still alive until the day is missed', () => {
  assert.equal(streak(['2026-12-12', '2026-12-13', '2026-12-14'], TODAY), 3);
  assert.equal(streak(['2026-12-12', '2026-12-13'], TODAY), 2, 'not studied yet today');
  assert.equal(streak(['2026-12-10', '2026-12-11'], TODAY), 0);
  assert.equal(streak(['2026-12-12', '2026-12-14'], TODAY), 1);
  assert.deepEqual(addStudyDay(['2026-12-13'], TODAY), ['2026-12-13', TODAY]);
  assert.deepEqual(addStudyDay([TODAY], TODAY), [TODAY]);
});

test('saved decks are validated; bad cards and duplicates dropped', () => {
  const good = card('c1');
  const parsed = parseDecks([
    { id: 'd1', name: 'Spanish', cards: [good, good, { ...good, id: 'c2', front: '' }, { ...good, id: 'c3', due: 'nope' }, { ...good, id: 'c4', interval: -1 }, null, { ...good, id: 'c5', ease: 99 }] },
    { id: 'd1', name: 'Dup', cards: [] }, { id: 'd2', name: '', cards: [] }, 7,
  ]);
  assert.deepEqual(parsed.map((d) => d.id), ['d1']);
  assert.deepEqual(parsed[0].cards.map((c) => c.id), ['c1', 'c5']);
  assert.equal(parsed[0].cards[1].ease, 2.5);
  assert.deepEqual(parseDecks('x'), []);
});
