import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cell, programmeCsv, reportCsv } from '../src/domain/csv.ts';
import { momentOf } from '../src/domain/days.ts';
import {
  callSheetHtml,
  programmeHtml,
  programmeText,
  callSheetText,
} from '../src/domain/papers.ts';
import { finish, start } from '../src/domain/run.ts';
import { DAY, HOUSE, act, pause, recital } from './kit.mjs';

const show = () =>
  recital(
    [
      act('a', { performers: ['Ada Sample'], piece: 'Sonatina', composer: 'Clementi' }),
      act('b', {
        performers: ['Ben Sample', 'Cleo Sample'],
        accompanist: 'Dora Sample',
        piece: 'Duet',
        setupId: 'cello',
        needs: ['stand'],
      }),
      pause('i'),
      act('c', { performers: ['Eli <b>Sample</b>'], piece: '"A" & B', seconds: null }),
    ],
    { target: 16 * 60 },
  );
const paper = { h24: false, dateText: '16 May 2027' };

test('the audience gets the order, the people and the music, and no times', () => {
  for (const text of [programmeHtml(show(), paper), programmeText(show(), paper)]) {
    const body = text.replace(/<style>[\s\S]*<\/style>/, '');
    for (const s of [
      'Winter recital',
      '16 May 2027',
      'Town hall',
      'Ada Sample',
      'Sonatina',
      'Clementi',
      'Dora Sample',
      'Interval',
    ])
      assert.ok(body.includes(s), s);
    assert.ok(body.indexOf('Ada Sample') < body.indexOf('Ben Sample'));
    assert.doesNotMatch(body, /\d:\d\d|\bmin\b|Cello \+ piano/);
  }
});

test('backstage gets times, setups, changes and who waits', () => {
  const html = callSheetHtml(show(), HOUSE, paper);
  for (const s of ['3:00 pm', '3:05 pm', 'Cello + piano', '2:00', 'Music stand', 'Ends'])
    assert.ok(html.includes(s), s);
  assert.match(html, /In the wings[\s\S]*Ben Sample/);
  assert.match(html, /about/i, 'one length is a guess and the paper says so');
  assert.match(callSheetText(show(), HOUSE, paper), /3:05 pm.*Ben Sample/);
});

test('typed text cannot become markup', () => {
  for (const html of [programmeHtml(show(), paper), callSheetHtml(show(), HOUSE, paper)]) {
    assert.doesNotMatch(html, /<b>Sample/);
    assert.ok(html.includes('Eli &lt;b&gt;Sample&lt;/b&gt;'));
    assert.ok(html.includes('&quot;A&quot; &amp; B'));
    assert.doesNotMatch(html, /<script|https?:\/\//i, 'nothing is loaded from anywhere');
  }
});

test('a cell that a spreadsheet would run becomes text', () => {
  for (const evil of ['=1+1', '+1', '-1', '@x', '\t=1', '\r=1', '\n=1', '  =1', '＝1'])
    assert.ok(cell(evil).replace(/^"/, '').startsWith("'"), JSON.stringify(evil));
  assert.deepEqual(['a', 'a,b', 'say "hi"', '3-4 time'].map(cell), [
    'a',
    '"a,b"',
    '"say ""hi"""',
    '3-4 time',
  ]);
});

test('the table: one row per item, every column filled from the plan', () => {
  const evil = recital([
    act('a', { performers: ['=HYPERLINK("x")'], piece: '@SUM(A1)' }),
    pause('i'),
  ]);
  const [head, first, second, end] = programmeCsv(evil, HOUSE, false).split('\r\n');
  assert.equal(head.split(',')[0], 'No.');
  assert.ok(first.includes(`"'=HYPERLINK(""x"")"`) && first.includes("'@SUM(A1)"));
  assert.equal(second.split(',').length, head.split(',').length);
  assert.equal(end, '');
});

test('the report as a table', () => {
  let r = recital([act('a'), act('b')]);
  r = finish(start(r, HOUSE, momentOf(DAY, 901)), momentOf(DAY, 905));
  const rows = reportCsv(r, false).split('\r\n');
  assert.match(rows[0], /Planned start,Actual start/);
  assert.match(rows[1], /3:00 pm,3:01 pm,3:00,4:00/);
  assert.match(rows[2], /3:03 pm,,3:00,,/);
});
