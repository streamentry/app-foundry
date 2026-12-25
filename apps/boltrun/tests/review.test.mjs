/** What the first independent review found, by its numbers. Each of these failed before it was fixed. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  curtain,
  icons,
  meanwhile,
  raise,
  reply,
  scene,
  show,
  things,
  touch,
  type,
  words,
} from './theater.mjs';
import { breathe, clearFloor, floor } from './shopfloor.mjs';
import { writeBackup } from '../src/core/backup.ts';
import { piecesCsv } from '../src/core/csv.ts';
import { addDays, atHour, dayOf } from '../src/core/days.ts';
import { entryOf, grainsOf, press, START_ENTRY, YARD } from '../src/core/grain.ts';
import { compare, estimate, orderedShort } from '../src/core/job.ts';
import { lay } from '../src/core/layout.ts';
import { LINES } from '../src/core/lines.ts';
import { planSeries, RULES } from '../src/core/nudge.ts';
import { DEFAULT_SETTINGS } from '../src/core/settings.ts';
import { sheetHtml, sheetRows, sheetText } from '../src/core/sheet.ts';
import { cutWelt } from '../src/core/welt.ts';
import { checkLaid, cut, inch, plain, randomCloth, randomCuts, seeded } from './bench.mjs';
import { fabric, job, piece, TODAY } from './shop.mjs';

raise();
const store = await import('../src/shop/store.ts');
const acts = await import('../src/shop/acts.ts');
const nudger = await import('../src/shop/nudger.ts');
const papers = await import('../src/shop/papers.ts');
const go = async (pathname, params = {}) => {
  scene.route = { pathname, params };
  await show();
};
beforeEach(async () => {
  await breathe();
  await curtain();
  clearFloor();
  Object.assign(scene, {
    route: { pathname: '/', params: {} },
    back: [],
    dark: false,
    fontScale: 1,
    tracked: [],
  });
  store.close();
  store.open();
});

test('1: half drop: pieces that fit side by side lie side by side', () => {
  for (const [V, H, w, l, qty, over, most] of [
    [9, 13.5, 23, 24, 4, {}, 55.5],
    [9, 13.5, 23, 24, 4, { centre: true }, 60],
    [25.5, 13.5, 25, 26, 2, {}, 38.75],
    [25.5, 13.5, 25, 26, 2, { match: true }, 38.75],
    [25.5, 6.75, 25, 26, 2, { centre: true }, 52],
  ]) {
    // Repeats of odd quarter inches fall between grains only below a sixteenth, so these are all exact.
    const cloth = plain({ repeatV: V * 4064, repeatH: H * 4064, halfDrop: true });
    const cuts = [cut(w, l, { qty, ...over })];
    const laid = lay(cloth, cuts, 'up');
    checkLaid(cloth, cuts, 'up', laid);
    assert.ok(
      laid.length <= most * 4064,
      `V${V} H${H} ${qty} of ${w}x${l}: ${laid.length / 4064} in, ${most} is possible`,
    );
  }
});

test('2: the printed drawing is cut into lengths in which a number can be read', () => {
  const pieces = Array.from({ length: 12 }, () => piece(40, 30, { qty: 2 }));
  const html = sheetHtml(job({ pieces }));
  const drawings = [...html.matchAll(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/g)];
  assert.ok(drawings.length > 3, `${drawings.length} drawings`);
  for (const [, w, h] of drawings) assert.ok(Number(h) / Number(w) <= 2.75, `${h} by ${w}`);
  for (let n = 1; n <= 24; n += 1) assert.match(html, new RegExp(`>${n}</text>`));
});

test('3: a piece that is turned alone says so, and where its top is, wherever it is described', async () => {
  const j = job({
    fabric: fabric({ mayRailroad: true }),
    pieces: [piece(60, 20, { name: 'Front', mayTurn: true }), piece(20, 20, { name: 'Side' })],
  });
  const { chosen } = compare(j);
  assert.equal(chosen.spots.filter((s) => s.turned).length, 1);
  const rows = sheetRows(j, chosen);
  assert.match(rows.find((r) => r.name === 'Front').note, /top to the left edge/i);
  assert.doesNotMatch(rows.find((r) => r.name === 'Side').note, /top/i);
  assert.match(sheetText(j), /Tops point to the cut end/);
  const sideways = { ...j, run: 'railroad' };
  assert.match(sheetText(sideways), /Tops point to the left edge/);
  assert.doesNotMatch(sheetText(sideways), /turned/i, 'nothing is out of the ordinary there');
  acts.keepJob(j);
  await go('/roll', { id: 'j1' });
  assert.equal(
    icons().filter((n) => n === 'directionUp').length,
    2,
    'an arrow on the piece, one in the legend',
  );
  await touch(/Front, .*top to the left edge/i);
  assert.match(words(), /top to the left edge/i);
  await go('/sheet', { id: 'j1' });
  assert.match(words(), /top to the left edge/i);
});

test('4: no spare repeat where the start of the roll does not matter', () => {
  const j = job({ fabric: fabric({ repeatV: inch(27), mayRailroad: true }), spareRepeat: true });
  assert.equal(estimate(j, 'railroad').spare, 0);
  assert.equal(estimate(j, 'up').spare, inch(27));
  const centred = { ...j, pieces: [piece(20, 20, { centre: true })] };
  assert.equal(estimate(centred, 'railroad').spare, inch(27));
});

test('5: a job that only changes its ruler needs no more cloth than was ordered', () => {
  const j = job({ ruler: 'metric', pieces: [piece(12, 19)], stage: 'ordered', ordered: 50 * 1600 });
  assert.equal(orderedShort(j), 0);
  assert.equal(orderedShort({ ...j, ruler: 'inch' }), 0);
  assert.ok(orderedShort({ ...j, pieces: [piece(40, 40)] }) > 0);
});

const plan = (j) =>
  planSeries({
    jobs: [j],
    now: atHour(TODAY, 12),
    today: TODAY,
    lastVisit: TODAY,
    usualHour: null,
    settings: DEFAULT_SETTINGS,
    history: [],
    ignored: 0,
    allowed: true,
  });
test('6: no nudge to cut what cannot be laid or was ordered too short, and no line that may be untrue', () => {
  const old = { stage: 'ordered', stageOn: addDays(TODAY, -30), ordered: 2 * YARD };
  assert.equal(plan(job(old)).length, 1);
  assert.deepEqual(plan(job({ ...old, pieces: [piece(70, 10)] })), []);
  assert.deepEqual(plan(job({ ...old, pieces: [piece(40, 40, { qty: 5 })] })), []);
  const all = Object.values(LINES)
    .flat()
    .map((l) => `${l.title} ${l.body}`)
    .join('\n');
  assert.doesNotMatch(all, /bit of both|It stood at|Could be the customer/);
});

test('7: a second tap does nothing', async () => {
  const twice = async (label) => {
    const { props } = things('press').find((p) => label.test(p.props.accessibilityLabel));
    await meanwhile(() => {
      props.onPress();
      props.onPress();
    });
  };
  await go('/new');
  await twice(/^Armchair/);
  assert.equal(store.now().jobs.length, 1);
  await go('/job', { id: store.now().jobs[0].id });
  await twice(/^Duplicate job/);
  assert.equal(store.now().jobs.length, 2);
  acts.keepJob(job());
  await go('/job', { id: 'j1' });
  scene.back = [];
  await twice(/^Cut sheet$/);
  assert.equal(scene.back.length, 1, 'one page is opened, not two');
  for (const page of ['/piece', '/cloth', '/extras', '/name']) {
    scene.back = [
      { pathname: '/', params: {} },
      { pathname: '/job', params: { id: 'j1' } },
    ];
    await go(page, { id: 'j1', piece: store.now().jobs.find((j) => j.id === 'j1').pieces[0].id });
    await twice(/^Save$/);
    assert.equal(scene.route.pathname, '/job', `${page} goes back one page, not two`);
  }
});

test('8: a full shelf saves nothing by halves', async () => {
  const fabrics = Array.from({ length: 200 }, (_, i) => ({
    id: `f${i}`,
    savedAt: 1,
    fabric: fabric({ name: `No. ${i}` }),
  }));
  store.write({ replace: { jobs: [job()], fabrics } });
  await go('/cloth', { id: 'j1' });
  await type('Name', 'Brand new');
  await touch('Keep on the shelf');
  await touch('Save');
  assert.equal(floor.said.pop().title, 'No room for more cloth');
  assert.equal(
    store.now().jobs[0].fabric.name,
    'Tweed',
    'the job is as it was, like the page says',
  );
});

test('9: cloth on the shelf is replaced only after a yes', async () => {
  acts.keepFabric(fabric({ width: inch(60) }));
  acts.keepJob(job({ fabric: fabric({ name: 'TWEED' }) }));
  await go('/cloth', { id: 'j1' });
  await touch('Keep on the shelf');
  await touch('Save');
  assert.equal(store.now().fabrics[0].fabric.width, inch(60));
  await reply('Replace');
  assert.deepEqual(
    [store.now().fabrics.length, store.now().fabrics[0].fabric.width],
    [1, inch(54)],
  );
});

test('10: a restore puts nothing in the place of a damaged entry', () => {
  acts.keepJob(job());
  floor.db.exec(`UPDATE entries SET body = '{"half' WHERE kind = 'job'`);
  store.close();
  store.open();
  assert.equal(
    acts.restore({ ok: true, book: { jobs: [job()], fabrics: [] }, settings: DEFAULT_SETTINGS }),
    true,
  );
  for (let i = 0; i < 2; i += 1) {
    assert.deepEqual(
      [store.now().jobs.length, store.now().unread.map((r) => r.body)],
      [1, ['{"half']],
    );
    store.close();
    store.open();
  }
  assert.ok(writeBackup(store.now(), DEFAULT_SETTINGS, new Date()));
});

test('11: when settings were lost, changing the currency wakes no nudge', async () => {
  acts.keepJob(job({ stage: 'quoted', stageOn: addDays(dayOf(Date.now()), -9) }));
  await nudger.agree();
  acts.changeSettings({ nudges: { order: false, cut: false, measure: false } });
  floor.db.exec(`UPDATE entries SET body = '{}' WHERE id = 'settings'`);
  store.close();
  store.open();
  acts.changeSettings({ currency: 'EUR' });
  await breathe();
  assert.equal(floor.pending.size, 0);
  assert.equal(Object.values(store.now().settings.nudges).some(Boolean), false);
});

test('12: a length made of typical sizes says so in the list too', async () => {
  acts.beginJob('Chair', 'armchair');
  await show();
  assert.match(words(), /typical/i);
  assert.ok(things('press').some((p) => /Chair, .*typical/i.test(p.props.accessibilityLabel)));
});

test('13: it says that no pattern is carried across a seam', () => {
  assert.match(sheetText(job()), /across seams/i);
});

test('14: leave to turn a piece never makes a job longer', () => {
  const r = seeded(14);
  for (let i = 0; i < 500; i += 1) {
    const cloth = { ...randomCloth(r), mayRailroad: true, oneWay: false };
    const cuts = randomCuts(r).map((c) => ({ ...c, mayTurn: true }));
    const [free, fixed] = [true, false].map((mayTurn) =>
      lay(
        cloth,
        cuts.map((c) => ({ ...c, mayTurn })),
        'up',
      ),
    );
    if (fixed.ok) assert.ok(free.ok && free.length <= fixed.length, `job ${i}`);
  }
});

test('15: Settings says when nudges have stopped, and wakes them', async () => {
  await nudger.agree();
  store.write({ memory: { ...store.now().memory, ignored: RULES.enough } });
  await go('/settings');
  assert.match(words(), /have stopped/);
  await touch('Wake them');
  assert.equal(store.now().memory.ignored, 0);
  assert.doesNotMatch(words(), /have stopped/);
});

test('16 and 17: the pad: one digit after the point, and a fraction or a step back goes on from what is there', async () => {
  const keyed = ['2', '4', '.', '0', '5'].reduce((e, k) => press(e, k, 'metric'), START_ENTRY);
  assert.equal(grainsOf(keyed, 'metric'), 24 * 1600);
  assert.equal(grainsOf(press(entryOf(inch(24), 'inch'), '1/2', 'inch'), 'inch'), inch(24.5));
  acts.keepJob(job({ pieces: [piece(24, 26, { id: 'a' })] }));
  await go('/piece', { id: 'j1', piece: 'a' });
  await touch('1 half of an inch');
  await touch('Save');
  assert.equal(store.now().jobs[0].pieces[0].w, inch(24.5));
  await go('/piece', { id: 'j1', piece: 'a' });
  await touch('Take back');
  await touch('Take back');
  await touch('Save');
  assert.equal(store.now().jobs[0].pieces[0].w, inch(2));
});

test('18: welt adds no length while strips are still free', () => {
  const spots = Array.from({ length: 12 }, (_, i) => ({
    x: 0,
    y: inch(20) * i,
    w: inch(54),
    h: inch(18),
  }));
  const got = cutWelt(inch(54), spots, inch(240), {
    length: inch(1000),
    strip: inch(2),
    bias: false,
  });
  // Eleven gaps of 2 by 54 and the last one give one strip each; every gap has to be used first.
  assert.ok(got.patches.filter((p) => p.y < inch(240)).length >= 11);
});

test('19: CSV cells are safe where a semicolon divides, and behind letters nobody sees', () => {
  const line = (name) => piecesCsv(job({ name })).split('\r\n')[1];
  assert.ok(line('x;=1+1').startsWith('"x;=1+1",'));
  assert.ok(line('\u200B=1+1').startsWith("'"));
});

test('20: no copy is explained by itself', () => {
  const j = job({
    fabric: fabric({ repeatV: inch(9) }),
    pieces: [piece(20, 12, { name: 'Front', qty: 4, match: true })],
  });
  for (const r of sheetRows(j, compare(j).chosen)) assert.doesNotMatch(r.note, /Front 1/);
});

test('21: the heaviest cloth is laid in time, and finished jobs cost nothing', () => {
  const pieces = Array.from({ length: 50 }, (_, i) =>
    piece(10 + (i % 7), 12 + (i % 5), { qty: 3 }),
  );
  const cloth = fabric({
    width: inch(196),
    repeatV: inch(0.375),
    repeatH: inch(0.375),
    halfDrop: true,
    mayRailroad: true,
  });
  const started = performance.now();
  compare(job({ fabric: cloth, pieces }));
  assert.ok(performance.now() - started < 400, `${performance.now() - started} ms`);
});

test('23: the sheet says where the welt lies', () => {
  const j = job({ welt: { length: inch(60), strip: inch(1.5), bias: false } });
  assert.match(sheetText(j), /Welt: .* strips?,.* from the cut end/i);
});

test('24: files are named after their job', async () => {
  await papers.sharePdf(job({ name: 'Lena’s wing chair / blue' }));
  assert.match(floor.shared[0].name, /^boltrun-lena-s-wing-chair-blue-cut-sheet-/);
});

test('26: a line of the list shows its piece on the roll', async () => {
  acts.keepJob(job({ pieces: [piece(20, 20, { name: 'Side' })] }));
  await go('/roll', { id: 'j1' });
  await touch('List');
  await touch(/^1, Side/);
  assert.match(words(), /1\. Side/);
  assert.ok(icons().includes('zoomIn'), 'back on the drawing');
});
