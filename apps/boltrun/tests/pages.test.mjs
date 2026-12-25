/** The real pages, operated by the names of their controls. What they look like is not tested here or anywhere yet. */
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
import { clearFloor, floor } from './shopfloor.mjs';
import { addDays, dayOf } from '../src/core/days.ts';
import { compare } from '../src/core/job.ts';
import { inch } from './bench.mjs';
import { fabric, job, piece } from './shop.mjs';

raise();
const store = await import('../src/shop/store.ts');
const acts = await import('../src/shop/acts.ts');

const go = async (pathname, params = {}) => {
  scene.route = { pathname, params };
  await show();
};
beforeEach(async () => {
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

test('from nothing to a length: new job, armchair, and the worksheet has an answer', async () => {
  await show();
  assert.match(words(), /Nothing on the table/);
  await touch('New job');
  await type('Name of the job', 'Lena, blue chair');
  await touch(/^Armchair, 14 pieces/);
  assert.equal(scene.route.pathname, '/job');
  const [mine] = store.now().jobs;
  assert.equal(mine.name, 'Lena, blue chair');
  assert.match(words(), /To order/);
  assert.match(words(), /9 sizes typical, not measured/);
});

test('a piece by hand on the tape pad: 24 1/2 by 26, two of them, motif in the middle', async () => {
  const j = job({ pieces: [], fabric: fabric({ repeatV: inch(27), repeatH: inch(27) }) });
  acts.keepJob(j);
  await go('/job', { id: 'j1' });
  assert.match(words(), /No pieces yet/);
  await touch('Add piece');
  for (const key of ['2', '4', '1 half of an inch']) await touch(key);
  await touch(/^Height/);
  for (const key of ['2', '6']) await touch(key);
  await touch('One more');
  await touch('Motif in the middle');
  await touch('Save');
  assert.equal(scene.route.pathname, '/job');
  const [p] = store.now().jobs[0].pieces;
  assert.deepEqual([p.w, p.l, p.qty, p.centre, p.name], [inch(24.5), inch(26), 2, true, 'Seat']);
});

test('save, next: several pieces without leaving the page', async () => {
  acts.keepJob(job({ pieces: [] }));
  await go('/piece', { id: 'j1' });
  for (const name of ['One', 'Two']) {
    await touch('9');
    await touch(/^Height/);
    await touch('8');
    await type('Name', name);
    await touch('Save, next');
  }
  assert.deepEqual(
    store.now().jobs[0].pieces.map((p) => [p.name, p.w, p.l]),
    [
      ['One', inch(9), inch(8)],
      ['Two', inch(9), inch(8)],
    ],
  );
  assert.equal(scene.guard, null, 'nothing is left to save');
});

test('a size that is changed is no longer typical; one that is only looked at still is', async () => {
  acts.keepJob(job({ pieces: [piece(20, 20, { id: 'a', typical: true, name: 'Top' })] }));
  await go('/piece', { id: 'j1', piece: 'a' });
  await touch('Save');
  assert.equal(store.now().jobs[0].pieces[0].typical, true);
  await go('/piece', { id: 'j1', piece: 'a' });
  await touch('2');
  await touch('1');
  await touch('Save');
  assert.deepEqual(
    [store.now().jobs[0].pieces[0].typical, store.now().jobs[0].pieces[0].w],
    [false, inch(21)],
  );
});

test('leaving an editor with changes asks first', async () => {
  acts.keepJob(job());
  await go('/piece', { id: 'j1' });
  assert.equal(scene.guard, null);
  await touch('5');
  assert.equal(typeof scene.guard, 'function');
  let left = false;
  scene.guard({ repeat: () => (left = true) });
  await reply('Leave');
  assert.equal(left, true);
});

test('a piece that does not fit is named with its reason, and the other run is offered', async () => {
  const j = job({
    fabric: fabric({ mayRailroad: true }),
    pieces: [piece(64, 30, { name: 'Headboard front' })],
  });
  acts.keepJob(j);
  await go('/job', { id: 'j1' });
  assert.match(words(), /Headboard front does not fit between the edges/);
  assert.ok(things('press').find((p) => p.props.accessibilityLabel === 'Cut sheet').props.disabled);
  await touch(/^Railroaded/);
  assert.equal(store.now().jobs[0].run, 'railroad');
  assert.doesNotMatch(words(), /does not fit between the edges/);
});

test('the roll: every piece can be found, asked and heard; the list says the same', async () => {
  const j = job({
    fabric: fabric({ repeatV: inch(27), repeatH: inch(27), mayRailroad: true }),
    pieces: [
      piece(24, 26, { name: 'Seat', centre: true }),
      piece(12, 20, { name: 'Arm', part: 'arm', qty: 3 }),
    ],
    welt: { length: inch(200), strip: inch(1.5), bias: true },
  });
  acts.keepJob(j);
  await go('/roll', { id: 'j1' });
  const { chosen } = compare(j);
  const drawn = things('press').filter((p) => /from the cut end/.test(p.props.accessibilityLabel));
  assert.equal(drawn.length, 4);
  assert.equal(chosen.spots.length, 4);
  await touch(/^\d, Seat, 24 inches by 26 inches/);
  assert.match(words(), /a motif sits in its middle/);
  await touch('Zoom in');
  await touch('Fit the width');
  await touch('List');
  assert.match(words(), /Seat, 24 in × 26 in/);
  assert.match(words(), /bias strip/);
  await touch(/^Railroaded/);
  assert.equal(store.now().jobs[0].run, 'railroad');
});

test('cloth: repeat on the pad, half drop, price; faults hold the save back', async () => {
  acts.keepJob(job());
  await go('/cloth', { id: 'j1' });
  assert.throws(
    () => things('press').find((p) => p.props.accessibilityLabel === 'Half drop').props,
    TypeError,
  );
  await touch(/^Repeat along/);
  for (const k of ['2', '7']) await touch(k);
  await touch(/^Repeat across/);
  await touch('9');
  await touch('Half drop');
  await type('Price', '48.50');
  await touch(/^Usable width/);
  await touch('5');
  assert.equal(
    things('press').find((p) => p.props.accessibilityLabel === 'Save').props.disabled,
    true,
  );
  assert.match(words(), /Between 12 in/);
  await touch('4');
  await type('Name', ' Ticking ');
  await touch('Keep on the shelf');
  await touch('Save');
  const { fabric: f } = store.now().jobs[0];
  assert.deepEqual(
    [f.repeatV, f.repeatH, f.halfDrop, f.width, f.name],
    [inch(27), inch(9), true, inch(54), 'Ticking'],
  );
  assert.deepEqual(f.price, { minor: 4850, per: 'yard', currency: 'USD' });
  assert.equal(store.now().fabrics.length, 1);
});

test('cloth from the shelf fills everything in; taking the repeat out takes the half drop with it', async () => {
  acts.keepFabric(
    fabric({ name: 'Dots', repeatV: inch(4), repeatH: inch(4), halfDrop: true, motifX: inch(2) }),
  );
  acts.keepJob(job());
  await go('/cloth', { id: 'j1' });
  await touch('From the shelf: Dots');
  await touch(/^Repeat across/);
  await touch('None');
  await touch('Save');
  const { fabric: f } = store.now().jobs[0];
  assert.deepEqual(
    [f.name, f.repeatV, f.repeatH, f.halfDrop, f.motifX],
    ['Dots', inch(4), 0, false, null],
  );
});

test('welt and allowances', async () => {
  acts.keepJob(job({ fabric: fabric({ repeatV: inch(10) }) }));
  await go('/extras', { id: 'j1' });
  await touch(/^Total length/);
  for (const k of ['3', '6', '0']) await touch(k);
  assert.match(words(), /That is 10 yd/);
  await touch('Bias');
  await touch('More waste');
  await touch('One spare repeat');
  await touch('Save');
  const j = store.now().jobs[0];
  assert.deepEqual(
    [j.welt, j.waste, j.spareRepeat],
    [{ length: inch(360), strip: inch(1.5), bias: true }, 1, true],
  );
});

test('units: a job changes its ruler and no length moves', async () => {
  acts.keepJob(job());
  const before = store.now().jobs[0].pieces;
  await go('/name', { id: 'j1' });
  await touch('Centimeters');
  await touch('Save');
  assert.equal(store.now().jobs[0].ruler, 'metric');
  assert.deepEqual(store.now().jobs[0].pieces, before);
  await go('/job', { id: 'j1' });
  assert.match(words(), /61 cm × 66 cm/);
});

test('stages: quoted asks about nudges once; cut goes to the other list', async () => {
  acts.keepJob(job());
  await go('/job', { id: 'j1' });
  await touch('Quoted');
  assert.match(words(), /A nudge if this one goes quiet/);
  await touch('No, thanks');
  assert.doesNotMatch(words(), /A nudge if this one goes quiet/);
  await touch('Ordered');
  await touch('Cut');
  assert.equal(floor.finished, 1);
  await go('/');
  assert.match(words(), /Nothing on the table/);
  await touch('Cut');
  assert.match(words(), /Armchair/);
});

test('ordered, then grown: the worksheet says by how much', async () => {
  acts.keepJob(job({ stage: 'ordered', ordered: 18288 * 6 }));
  await go('/job', { id: 'j1' });
  assert.doesNotMatch(words(), /needs .* more/);
  await meanwhile(() => acts.editJob('j1', { pieces: [piece(24, 50)] }));
  assert.match(words(), /You ordered 3\/4 yd\. The job now needs 3\/4 yd more\./);
});

test('sharing: PDF, text and CSV leave through the share sheet; a failure is said', async () => {
  acts.keepJob(job());
  await go('/sheet', { id: 'j1' });
  await touch('Share PDF');
  await touch('Share text');
  await touch('Share CSV');
  assert.equal(floor.shared.length, 3);
  assert.deepEqual(
    scene.tracked.map(([, p]) => p.feature),
    ['sheet_pdf', 'sheet_text', 'pieces_csv'],
  );
  floor.shareBreaks = true;
  await touch('Share PDF');
  assert.equal(floor.said.pop().title, 'Nothing was shared');
  await touch('Mark quoted');
  assert.equal(store.now().jobs[0].stage, 'quoted');
});

test('deleting a job asks, and a page about a job that is gone says so', async () => {
  acts.keepJob(job());
  await go('/job', { id: 'j1' });
  await touch('Delete, Armchair');
  assert.equal(store.now().jobs.length, 1);
  await reply('Delete');
  assert.equal(store.now().jobs.length, 0);
  for (const page of ['/job', '/piece', '/cloth', '/extras', '/roll', '/sheet', '/name']) {
    await go(page, { id: 'j1' });
    assert.match(words(), /not here any more/, page);
  }
});

test('settings: a first yes to one kind of nudge is a yes to that kind only', async () => {
  acts.keepJob(job({ stage: 'quoted', stageOn: addDays(dayOf(Date.now()), -9) }));
  await go('/settings');
  await touch('Ordered, not cut');
  assert.deepEqual(store.now().settings.nudges, { order: false, cut: true, measure: false });
  assert.equal(floor.pending.size, 0);
  await touch('Quoted, not ordered');
  assert.equal(floor.pending.size, 1);
  await touch('At my usual hour');
  await touch('Later');
  assert.equal(store.now().settings.hour, 18);
});

test('the steps given to App Review lead where they say', async () => {
  await show();
  await touch('New job');
  await touch(/^Dining seat/);
  assert.equal(compare(store.now().jobs[0]).chosen.order, 0.75 * 146304);
  await touch(/^Cloth, Unnamed cloth/);
  await touch(/^Repeat along the roll/);
  await touch('2');
  await touch('7');
  await touch('Save');
  assert.equal(compare(store.now().jobs[0]).chosen.order, 1.5 * 146304);
  await touch('Open the roll');
  await touch(/^1, Seat/);
  assert.match(words(), /Here because a motif sits in its middle/);
  scene.route = scene.back.pop();
  await show();
  await touch('Cut sheet');
  await touch('Share PDF');
  assert.match(floor.shared[0].name, /pdf$/);
  scene.route = scene.back.pop();
  await show();
  await touch('Quoted');
  await touch('Yes, nudge me');
  assert.equal(store.now().memory.answer, 'yes');
});

/** Every page with a full book, in both themes, in both rulers and with large text. */
const PAGES = [
  '/',
  '/new',
  '/job',
  '/name',
  '/piece',
  '/cloth',
  '/extras',
  '/roll',
  '/sheet',
  '/settings',
];
for (const pathname of PAGES)
  test(`${pathname}: renders everywhere, every control has a name, a role and room for a finger`, async () => {
    const { sampleJobs } = await import('../src/core/sample.ts');
    for (const [dark, ruler, fontScale] of [
      [false, 'inch', 1],
      [true, 'metric', 2],
    ]) {
      Object.assign(scene, { dark, fontScale });
      const jobs = sampleJobs(dayOf(Date.now())).map((j) => ({ ...j, ruler }));
      await curtain();
      store.write({ replace: { jobs, fabrics: [{ id: 'f', savedAt: 1, fabric: fabric() }] } });
      await go(pathname, { id: jobs[0].id, piece: jobs[0].pieces[0].id });
      assert.ok(icons().length > 0, 'something to look at');
      for (const { props, style, words: text } of things('press')) {
        assert.ok(props.accessibilityLabel?.trim(), `unnamed: ${text}`);
        assert.ok(props.accessibilityRole, `no role: ${props.accessibilityLabel}`);
        const onRoll = /from the cut end/.test(props.accessibilityLabel);
        const tall = style.minHeight ?? style.height ?? style.padding * 2 + 60;
        assert.ok(onRoll || tall >= 44 || pathname === '/', `${props.accessibilityLabel}: ${tall}`);
      }
      for (const { props } of things('input')) assert.ok(props.accessibilityLabel);
      assert.doesNotMatch(words(), /undefined|NaN|\[object|null/);
    }
  });
