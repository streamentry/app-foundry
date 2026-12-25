import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cell, hireTable } from '../src/core/sheet.ts';
import { DISCLAIMER, reportHtml, reportOf } from '../src/core/report.ts';
import {
  clearPictures,
  finishBack,
  finishOut,
  setChanged,
  setDamage,
  setReading,
  settle,
  shoot,
  skip,
} from '../src/core/hire.ts';
import { allBack, away, fresh, must, NOW, returned, shotFor, withOut } from './support/hires.mjs';

test('a cell that a spreadsheet could run as a formula gets an apostrophe', () => {
  for (const evil of ['=1+1', '+1', '-1', '@SUM(A1)', '\t=1', ' =1', '\r=1', '＝1'])
    assert.match(cell(evil), /^"?'/, JSON.stringify(evil));
  assert.equal(cell('Trailer'), 'Trailer');
  assert.equal(cell('He said "hi", twice'), '"He said ""hi"", twice"');
  assert.equal(cell('two\nlines'), '"two\nlines"');
});

test('the table has one row per hire with sums as plain figures', () => {
  let h = returned(NOW, 1, 2, { deposit: { minor: 20000, mark: '$', places: 2 }, note: '=cmd()' });
  h = must(settle(h, { kind: 'refunded', minor: 15050, at: NOW }));
  const rows = hireTable([h, away(2, 1)]).split('\r\n');
  assert.equal(rows.length, 4);
  assert.equal(rows[3], '');
  const heads = rows[0].split(',');
  const first = Object.fromEntries(rows[1].split(',').map((v, i) => [heads[i], v]));
  assert.equal(first.Deposit, '200.00');
  assert.equal(first.Refunded, '150.50');
  assert.equal(first.Currency, '$');
  assert.equal(first.Returned, '2026-12-25 08:10');
  assert.equal(first.Matched, '2');
  assert.equal(first.Note, "'=cmd()");
  assert.equal(rows[2].split(',').length, heads.length);
});

test('the report has every pair with its times, readings, marks and the fixed line', () => {
  let h = fresh(1, 3, { agreement: 'A-77', note: 'Gate code' });
  h = withOut(h);
  h = must(setDamage(h, h.views[0].id, 'Scratch by the door', NOW));
  h = must(setReading(h, 'out', h.views[1].id, '1204.5', NOW));
  h = must(finishOut(h, NOW));
  h = must(shoot(h, 'back', h.views[0].id, shotFor(h)));
  h = must(setChanged(h, h.views[0].id, 'Longer now'));
  h = must(shoot(h, 'back', h.views[1].id, shotFor(h)));
  h = must(setReading(h, 'back', h.views[1].id, '1211', NOW));
  h = must(skip(h, h.views[2].id, 'other', 'Wall'));
  h = must(finishBack(h, NOW));
  const r = reportOf(h, NOW);
  assert.equal(r.pairs.length, 3);
  assert.equal(r.pairs[0].damage, 'Scratch by the door');
  assert.equal(r.pairs[0].changed, 'Longer now');
  assert.equal(r.pairs[1].out.reading, '1204.5');
  assert.equal(r.pairs[1].back.reading, '1211');
  assert.match(r.pairs[2].back.text, /^Skipped: Wall$/);
  const html = reportHtml(r, new Map([[h.views[0].out.file, 'data:image/jpeg;base64,AAAA']]));
  assert.ok(html.includes(DISCLAIMER));
  assert.equal(
    DISCLAIMER,
    "These pictures and times are the user's own record from this phone. They have not been independently verified.",
  );
  assert.ok(html.includes('25 Dec 2026, 8:10 AM'));
  assert.ok(html.includes('data:image/jpeg;base64,AAAA'));
  assert.ok(html.includes('Picture not on this phone'));
  assert.doesNotMatch(html, /proof|evidence|certif/i);
});

test('what the user typed cannot become markup in the report', () => {
  const h = allBack(
    away(1, 1, {
      thing: '<img src=x onerror=alert(1)>',
      firm: 'A & "B"',
      note: "</style><script>'",
    }),
  );
  const html = reportHtml(reportOf(h, NOW), new Map());
  assert.doesNotMatch(html, /<script|<img src=x/);
  assert.ok(html.includes('A &amp; &quot;B&quot;'));
  const evil = new Map([[h.views[0].out.file, '"><script>']]);
  assert.doesNotMatch(reportHtml(reportOf(h, NOW), evil), /<script/);
});

test('an unfinished return and cleared pictures are said plainly', () => {
  assert.equal(reportOf(away(1, 1), NOW).pairs[0].back.text, 'Not taken yet');
  const cleared = must(clearPictures(returned(NOW, 1, 1), NOW));
  assert.match(reportHtml(reportOf(cleared, NOW), new Map()), /Picture not on this phone/);
});
