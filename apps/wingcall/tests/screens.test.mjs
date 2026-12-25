/** Every screen is drawn once in each of its important states, with stand-ins for the native views. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire, register } from 'node:module';
import { beforeEach, test } from 'node:test';
import { device, reset } from './support/device.mjs';
import { act, pause, recital } from './kit.mjs';
import { addDays, dayOf } from '../src/domain/days.ts';

register('./support/screens-loader.mjs', import.meta.url);
const { scene } = await import('./support/screen.mjs');
const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server');
const React = require(require.resolve('react', { paths: [require.resolve('react-dom')] }));
const store = await import('../src/state/store.ts');
const acts = await import('../src/state/act.ts');
const page = async (name) => (await import(`../app/${name}.tsx`)).default;
const pages = Object.fromEntries(
  await Promise.all(
    [
      '_layout',
      'index',
      'recital',
      'programme',
      'act',
      'break',
      'suggest',
      'run',
      'papers',
      'report',
      'stage',
      'settings',
    ].map(async (n) => [n, await page(n)]),
  ),
);

/** With WINGCALL_PAGES set to a folder, each drawing is also written there, to be looked at in a browser. */
const folder = process.env.WINGCALL_PAGES;
let drawings = 0;
function draw(name, params = {}, as = name) {
  scene.params = params;
  const html = renderToStaticMarkup(React.createElement(pages[name]));
  if (folder) {
    mkdirSync(folder, { recursive: true });
    drawings += 1;
    writeFileSync(
      `${folder}/${String(drawings).padStart(2, '0')}-${as}.html`,
      `<!doctype html><meta charset="utf-8"><body style="margin:0;width:${scene.width}px;font-family:-apple-system,sans-serif;color:${scene.dark ? '#E9F0EE' : '#12201F'};background:${scene.dark ? '#0E1417' : '#F2F4F1'}">${html}`,
    );
  }
  assert.doesNotMatch(html, /undefined|NaN|\[object/, as);
  return html
    .replace(/<[^>]*aria-label="([^"]*)"[^>]*>/g, ' [$1] ')
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ');
}
const today = dayOf(new Date());
const ID = 'sample-recital';

beforeEach(() => {
  reset();
  store.forget();
  store.open();
  Object.assign(scene, {
    height: 844,
    dark: false,
    fontScale: 1,
    width: 390,
    params: {},
    went: [],
  });
});

test('an empty book asks for a recital or offers the sample', () => {
  const text = draw('index', {}, 'home-empty');
  for (const s of ['No recital yet', 'Add recital', 'Open sample', '[Settings]'])
    assert.ok(text.includes(s), s);
});

test('home: the next recital with its end and its verdict', () => {
  acts.addSample();
  acts.putRecital(recital([act('a')], { id: 'old', name: 'Old one', date: '2020-01-01' }));
  const text = draw('index', {}, 'home');
  for (const s of ['Sample recital', 'In 12 days', 'Ends about', 'over', 'Past', 'Old one'])
    assert.ok(text.includes(s), s);
});

test('programme: end time, checks, clock, changes with their reason, tools', () => {
  acts.addSample();
  const text = draw('programme', { id: ID });
  for (const s of [
    'Ends about',
    'Not timed',
    'Over time',
    '3:00 pm',
    'Ada Sample',
    'Minuet in G (Petzold)',
    'Piano to Cello + piano',
    'Interval',
    'guess',
    'Add act',
    'Suggest',
    'Papers',
    'Run',
    '[Edit recital]',
  ])
    assert.ok(text.includes(s), s);
  assert.match(
    text,
    /\[2 of 16, 3:03 pm, Ada Sample, Minuet in G \(Petzold\), 1 minute 45 seconds, Piano, Footstool, Pinned\]/,
  );
  assert.ok(!text.includes('Undo last change'));
  acts.changeItems(ID, (i) => [...i].reverse());
  assert.ok(draw('programme', { id: ID }, 'programme-reversed').includes('[Undo last change]'));
});

test('programme: empty, dark, with large text, and a recital that is gone', () => {
  acts.putRecital(recital([]));
  assert.ok(draw('programme', { id: 'r1' }, 'programme-empty').includes('An empty stage'));
  assert.ok(draw('programme', { id: 'nope' }, 'gone').includes('not in the book'));
  acts.addSample();
  scene.dark = true;
  draw('programme', { id: ID }, 'programme-dark');
  scene.dark = false;
  scene.fontScale = 2;
  assert.ok(draw('programme', { id: ID }, 'programme-large').includes('3:03 pm'));
});

test('nudges are offered after a real programme, once, and never for the sample', () => {
  acts.putRecital(recital([act('a'), act('b'), act('c')], { date: '2099-01-01' }));
  assert.ok(draw('programme', { id: 'r1' }, 'programme-ask').includes('Shall I mention it'));
  store.save({ memory: { ...store.current().memory, answer: 'no' } });
  assert.ok(!draw('programme', { id: 'r1' }).includes('Shall I mention it'));
  acts.addSample();
  assert.ok(!draw('programme', { id: ID }).includes('Shall I mention it'));
});

test('the pages to write on, new and old', () => {
  acts.addSample();
  assert.ok(draw('recital', {}, 'recital-new').includes('Save'));
  assert.ok(draw('recital', { id: ID }, 'recital-old').includes('Copy recital'));
  const fresh = draw('act', { recitalId: ID }, 'act-new');
  assert.ok(
    fresh.includes('3 min') && fresh.includes('Voice + piano') && !fresh.includes('Move up'),
  );
  const old = draw('act', { recitalId: ID, id: 'sample-4' }, 'act-old');
  assert.ok(old.includes('Move up') && old.includes('Delete') && old.includes('5 / 16'));
  assert.ok(
    draw('break', { recitalId: ID }, 'break-new').includes('The stage can be set during this.'),
  );
  assert.ok(
    draw('break', { recitalId: ID, id: 'sample-awards' }, 'break-old').includes(
      'People stand on stage',
    ),
  );
  assert.ok(draw('act', { recitalId: ID, id: 'sample-interval' }).includes('not in the book'));
});

test('run: before, playing, between, in the wings, and at the end', () => {
  acts.putRecital(
    recital([act('a'), act('b', { setupId: 'cello' }), pause('i'), act('c')], { date: today }),
  );
  const P = { id: 'r1' };
  let text = draw('run', P, 'run-before');
  for (const s of ['Ready when you are', '[Start: Player a]', 'In the wings', 'Player b'])
    assert.ok(text.includes(s), s);
  acts.tapRun('r1', 'start');
  text = draw('run', P, 'run-playing');
  for (const s of [
    '[Finish: Player a]',
    '[Undo last tap]',
    'left',
    'Next',
    'Move later',
    'End here',
  ])
    assert.ok(text.includes(s), s);
  acts.tapRun('r1', 'finish');
  assert.ok(draw('run', P, 'run-between').includes('[Start: Player b]'));
  assert.ok(draw('programme', P, 'programme-locked').includes('Locked while the recital runs.'));
  assert.ok(draw('index', {}, 'home-running').includes('On now'));
  for (let i = 0; i < 3; i += 1) {
    acts.tapRun('r1', 'start');
    acts.tapRun('r1', 'finish');
  }
  text = draw('run', P, 'run-done');
  assert.ok(text.includes('That was the last one') && text.includes('Open report'));
  text = draw('report', P);
  for (const s of ['Ended', 'Playing', 'Between acts', 'Player a', 'actual', 'Share table'])
    assert.ok(text.includes(s), s);
  assert.ok(draw('programme', P, 'programme-ran').includes('Clear times'));
});

test('report without a run, papers, stage and settings', () => {
  acts.addSample();
  assert.ok(draw('report', { id: ID }, 'report-none').includes('Nothing was timed'));
  const papers = draw('papers', { id: ID });
  for (const s of ['Programme', 'Call sheet', '[Share PDF: Call sheet]', 'student names'])
    assert.ok(papers.includes(s), s);
  const stage = draw('stage');
  for (const s of [
    'Violin + piano',
    'Change times',
    '[Piano to Guitar]',
    'Rest between appearances',
    'In use',
  ])
    assert.ok(stage.includes(s), s);
  const settings = draw('settings');
  for (const s of [
    'No backup yet',
    'Save backup',
    'Restore backup',
    'Missing lengths',
    'Over time',
    'The day after',
    'usage statistics switch',
    'Privacy',
    'Terms',
  ])
    assert.ok(settings.includes(s), s);
  assert.ok(!settings.includes('could not be read'));
});

test('suggest shows that it is working; the root opens, and stops for a newer book', () => {
  acts.addSample();
  assert.ok(draw('suggest', { id: ID }).includes('Trying orders'));
  assert.ok(draw('_layout', {}, 'root').includes('stack'));
  device.db.exec("UPDATE desk SET body = '9' WHERE name = 'format'");
  store.forget();
  store.open();
  assert.ok(draw('_layout', {}, 'stuck').includes('Made by a newer Wingcall'));
});

test('a rehearsal leaves the recital where it is: ahead, and ready to be run again', () => {
  const soon = addDays(today, 3);
  acts.putRecital(recital([act('a')], { date: soon }));
  assert.ok(draw('run', { id: 'r1' }, 'run-early').includes('counts as a rehearsal'));
  acts.tapRun('r1', 'start');
  acts.tapRun('r1', 'finish');
  assert.ok(draw('run', { id: 'r1' }, 'run-rehearsed').includes('Clear times'));
  const home = draw('index', {}, 'home-rehearsed');
  assert.ok(home.includes('In 3 days') && !home.includes('Past'));
});

test('H1: from the report the way leads on, and a run that was ended by mistake goes on', () => {
  acts.putRecital(recital([act('a'), act('b')], { date: today }));
  acts.tapRun('r1', 'start');
  acts.tapRun('r1', 'close');
  const closed = draw('run', { id: 'r1' }, 'run-closed');
  assert.ok(
    closed.includes('Ended before the last act') &&
      !/ahead|behind|That was the last one/.test(closed),
  );
  const text = draw('report', { id: 'r1' }, 'report-closed');
  for (const s of ['Resume run', 'Programme', 'Share table']) assert.ok(text.includes(s), s);
});

test('H7: on its side, or with very large text, the programme keeps everything and scrolls', () => {
  acts.addSample();
  for (const [height, fontScale] of [
    [375, 1],
    [844, 3],
  ]) {
    Object.assign(scene, { height, fontScale });
    const text = draw('programme', { id: ID }, `programme-tight-${height}`);
    for (const s of [
      'Ends about',
      'Over time',
      'Ada Sample',
      'Suggest',
      'Papers',
      'Run',
      'Add act',
    ])
      assert.ok(text.includes(s), s);
    assert.ok(draw('run', { id: ID }, `run-tight-${height}`).includes('Skip act'));
  }
});

test('M1: with only the next act left, nobody is said to be free to go', () => {
  acts.putRecital(recital([act('a'), act('b')], { date: today }));
  acts.tapRun('r1', 'start');
  const text = draw('run', { id: 'r1' });
  assert.ok(text.includes('Nobody after the next act') && !text.includes('Nobody has to wait'));
});

test('breaks: iOS draws a dashed border only when all four sides have one color', () => {
  acts.addSample();
  scene.params = { id: ID };
  const html = renderToStaticMarkup(React.createElement(pages.programme));
  const dashed = [...html.matchAll(/style="([^"]*border-style:dashed[^"]*)"/g)].map((m) => m[1]);
  assert.equal(dashed.length, 3, 'welcome, interval and certificates');
  for (const style of dashed) assert.doesNotMatch(style, /border-inline-(start|end)-color/);
});

test('the hatching of a stage change reaches across the widest page', () => {
  acts.addSample();
  scene.params = { id: ID };
  const html = renderToStaticMarkup(React.createElement(pages.programme));
  const strokes = html.split('rotate(35deg)').length - 1;
  const bands = [...html.matchAll(/aria-label="Stage change[^"]* to [^"]*"/g)].length;
  // 2 wide and 9 apart; the last ones lean away from the edge.
  assert.ok((strokes / bands) * 11 >= 720, `${strokes} strokes in ${bands} bands`);
});
