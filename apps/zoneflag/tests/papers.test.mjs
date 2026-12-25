import test from 'node:test';
import assert from 'node:assert/strict';
import { at, feet, head, lawn, part, TODAY } from './support/lawn.mjs';
import { addHead, addStation, EMPTY_YARD, logRepair, mark, savePart } from '../src/yard/change.ts';
import { chartText, doorChart, PARTS_ON_CHART } from '../src/yard/chart.ts';
import { readCost, sayCost } from '../src/yard/cost.ts';
import { flagTable, repairTable } from '../src/yard/table.ts';
import { chartPage, PAPER, viewPage } from '../src/yard/print.ts';

test('a cost is read to the hundredth or refused, never rounded', () => {
  const good = [
    ['', null],
    ['24.50', 2450],
    ['24,5', 2450],
    ['0', 0],
    ['7', 700],
    ['0.07', 7],
    ['999999.99', 99_999_999],
    ['٧', 700],
  ];
  for (const [text, cost] of good) assert.deepEqual(readCost(text), { ok: true, cost }, text);
  for (const bad of [
    '-1',
    '1.234',
    '1,234',
    '1,234.50',
    '$5',
    '1e3',
    '5.',
    'abc',
    '1000000',
    '1 0',
  ])
    assert.equal(readCost(bad).ok, false, bad);
  assert.equal(sayCost(2450), '24.50');
  assert.equal(sayCost(700), '7');
  assert.equal(sayCost(7), '0.07');
  for (let c = 0; c < 30_000; c += 7) assert.equal(readCost(sayCost(c)).cost, c);
});

test('the door chart counts heads by kind and says where nothing is known', () => {
  const chart = doorChart(lawn(), 'feet');
  assert.deepEqual(
    chart.rows.map((r) => [r.no, r.name, r.waters, r.heads, r.runtime]),
    [
      [1, 'Front lawn', 'Lawn by the street', '2 spray, 1 not noted', '12 min'],
      [2, '', '', 'none flagged', ''],
      [3, 'Hedge', 'Hedge and roses', '1 rotor', '30 min drip'],
    ],
  );
  assert.deepEqual(chart.parts, [
    {
      title: 'Box by the maple',
      serves: 'Stations 1, 2',
      where: '14 ft 3 in from garage corner, 6 ft from driveway edge, 4 in deep',
    },
  ]);
});

test('the chart as text can be read without the app', () => {
  const text = chartText(lawn(), 'feet', TODAY);
  assert.match(
    text,
    /^1 {2}Front lawn\n {3}Lawn by the street\n {3}2 spray, 1 not noted\n {3}12 min$/m,
  );
  assert.match(text, /Box by the maple \(stations 1, 2\)/);
  assert.match(text, /14 ft 3 in from garage corner/);
  assert.doesNotMatch(text, /undefined|null|NaN/);
  assert.match(chartText(EMPTY_YARD, 'feet', TODAY), /No stations yet/);
});

const evil = '<img src=x onerror=alert(1)> & "Bob\'s"';
test('typed words cannot become markup on a page, and a page loads nothing from outside', () => {
  let y = addStation(EMPTY_YARD, { id: 's', no: 1, addedOn: TODAY });
  y = {
    ...y,
    stations: [{ ...y.stations[0], name: evil.slice(0, 40), waters: evil, runtime: evil }],
  };
  y = savePart(
    y,
    part('p', { name: evil.slice(0, 40), first: { from: evil.slice(0, 40), length: 80 } }),
  );
  y = { ...y, views: [{ id: 'v', name: evil.slice(0, 40), picture: null, addedOn: TODAY }] };
  for (const html of [chartPage(y, 'feet', TODAY), viewPage(y, y.views[0], null, 'feet', TODAY)]) {
    assert.doesNotMatch(html, /<img src=x/);
    assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org)/);
    assert.doesNotMatch(html, /<script/i);
  }
});

const heightOf = (html) => Number(/data-height="([\d.]+)"/.exec(html)[1]);
test('the door chart is one page, from one station to a full controller', () => {
  for (const count of [1, 6, 24, 48]) {
    let y = EMPTY_YARD;
    for (let no = 1; no <= count; no += 1) y = addStation(y, { id: `s${no}`, no, addedOn: TODAY });
    for (let i = 0; i < Math.min(100, count * 2 + 4); i += 1) y = savePart(y, part(`p${i}`));
    for (const system of ['feet', 'meters']) {
      const html = chartPage(y, system, TODAY);
      const paper = PAPER[system];
      assert.ok(heightOf(html) <= paper.h - 2 * paper.margin, `${count}: ${heightOf(html)}`);
      assert.equal(html.match(/<tr class="station"/g).length, count);
    }
  }
});

test('buried parts that do not fit on the chart are counted, not dropped in silence', () => {
  let y = EMPTY_YARD;
  for (let i = 0; i < PARTS_ON_CHART + 3; i += 1) y = savePart(y, part(`p${i}`));
  assert.match(chartPage(y, 'feet', TODAY), /3 more in the app/);
});

test('the picture page has every flag of that view and no other, at its place', () => {
  const y = lawn();
  const html = viewPage(y, y.views[0], 'data:image/jpeg;base64,AAAA', 'feet', TODAY);
  assert.equal(html.match(/data-flag="/g).length, 3);
  assert.equal(html.match(/data-part="/g).length, 1);
  assert.match(html, /data-flag="h1"/);
  assert.doesNotMatch(html, /data-flag="h3"/);
  assert.match(html, /data:image\/jpeg;base64,AAAA/);
  const box = /data-box="([\d.]+) ([\d.]+)"/.exec(html);
  const foot = /data-flag="h1" transform="translate\(([\d.]+) ([\d.]+)\)"/.exec(html);
  assert.ok(Math.abs(Number(foot[1]) / Number(box[1]) - 0.2) < 0.001);
  assert.ok(Math.abs(Number(foot[2]) / Number(box[2]) - 0.7) < 0.001);
});

/** A small reader, so that the table is checked as a spreadsheet would see it. */
function cells(csv) {
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < csv.length; i += 1) {
    const c = csv[i];
    if (quoted) {
      if (c === '"' && csv[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      rows.at(-1).push(cell);
      cell = '';
    } else if (c === '\r') {
      rows.at(-1).push(cell);
      cell = '';
      rows.push([]);
      i += 1;
    } else cell += c;
  }
  return rows.slice(0, -1);
}

test('the flag table holds heads and buried parts, one line each, all lines equally long', () => {
  const y = mark(lawn(), 'h1', { what: 'leaking', since: TODAY, note: 'at the base, badly' });
  const rows = cells(flagTable(y, 'feet'));
  assert.equal(rows.length, 1 + 4 + 1);
  for (const r of rows) assert.equal(r.length, rows[0].length);
  const first = Object.fromEntries(rows[0].map((h, i) => [h, rows[1][i]]));
  assert.equal(first.Station, '1');
  assert.equal(first.Kind, 'spray');
  assert.equal(first.Problem, 'leaking');
  assert.equal(first['Problem note'], 'at the base, badly');
  assert.equal(first['Across %'], '20');
  const box = Object.fromEntries(rows[0].map((h, i) => [h, rows[5][i]]));
  assert.equal(box.Station, '1 2');
  assert.equal(box['First tape'], '14 ft 3 in');
  assert.equal(box['First point'], 'garage corner');
});

test('no cell can start a formula, whatever hides in front of the sign', () => {
  const starts = [
    '=1+1',
    '+1',
    '-1',
    '@SUM(A1)',
    ' =1',
    '\u00a0=1',
    '\uff1d1',
    '\ufeff=1',
    '\u200b=1',
    '|calc',
  ];
  for (const did of starts) {
    const y = logRepair(
      lawn(),
      { id: 'r', on: TODAY, about: { kind: 'station', id: 's1' }, did, part: did, cost: 5 },
      false,
    );
    const row = cells(repairTable(y))[1];
    for (const cell of [row[2], row[3]]) assert.equal(cell[0], "'", JSON.stringify(cell));
  }
});

test('repairs come out by day with cost as a plain number', () => {
  let y = lawn();
  const r = (id, on, cost) => ({
    id,
    on,
    about: { kind: 'head', id: 'h4' },
    did: 'Riser',
    part: '',
    cost,
  });
  y = logRepair(y, r('b', '2027-05-01', 1250), false);
  y = logRepair(y, r('a', '2026-05-01', null), false);
  const rows = cells(repairTable(y));
  assert.deepEqual(
    rows.slice(1).map((c) => [c[0], c[1], c[4]]),
    [
      ['2026-05-01', 'Station 3, rotor, Front yard', ''],
      ['2027-05-01', 'Station 3, rotor, Front yard', '12.50'],
    ],
  );
});

test('300 heads make tables and pages quickly', () => {
  let y = lawn();
  for (let i = 0; i < 300; i += 1) y = addHead(y, head(`x${i}`, 's1', at('front', i, i)));
  y = savePart(y, part('p9', { depth: feet('1') }));
  const from = performance.now();
  flagTable(y, 'feet');
  viewPage(y, y.views[0], null, 'feet', TODAY);
  chartPage(y, 'meters', TODAY);
  assert.ok(performance.now() - from < 200);
});
