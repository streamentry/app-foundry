import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBackup, parseBackup, BACKUP_FORMAT } from '../src/domain/backup.ts';
import { csvCell, CSV_HEADER, toCSV } from '../src/domain/csv.ts';
import { makeJob } from '../src/domain/model.ts';
import { summarizeJobs } from '../src/domain/summary.ts';
import { escapeHtml, estimateHtml } from '../src/domain/reportHtml.ts';
import { job, planes, lines, items, settings } from './fixtures.mjs';

const data = { settings, priceItems: items, jobs: [job], planes, lines };
const good = () => JSON.parse(JSON.stringify(makeBackup(data, new Date('2026-12-05T10:00:00Z'))));
const parse = (obj) => parseBackup(JSON.stringify(obj));

test('backup round-trips exactly', () => {
  const backup = makeBackup(data, new Date('2026-12-05T10:00:00Z'));
  const back = parseBackup(JSON.stringify(backup));
  assert.deepEqual(back, backup);
  assert.equal(back.format, BACKUP_FORMAT);
  assert.equal(back.jobs[0].client, 'Dana Roe');
  assert.equal(back.lines[5].unitPriceCents, null);
  assert.equal(back.settings.businessName, 'Roe Roofing');
});

test('a backup without settings falls back to defaults', () => {
  const b = good();
  delete b.settings;
  assert.equal(parse(b).settings.wasteBp, 1000);
});

test('whole-file validation rejects malformed backups', () => {
  assert.throws(() => parseBackup('not json'), /not a PitchSquare backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parse({ ...good(), format: 'other' }), /not a PitchSquare backup/);
  assert.throws(() => parse({ ...good(), version: 2 }), /newer version/);
  assert.throws(() => parse({ ...good(), version: 0 }), /not supported/);
  assert.throws(() => parse({ ...good(), version: '1' }), /not a PitchSquare backup/);
  assert.throws(() => parse({ ...good(), planes: undefined }), /incomplete/);
  assert.throws(() => parse({ ...good(), jobs: Array.from({ length: 5001 }, () => ({})) }), /too large/);
});

test('rejects bad rows, duplicate ids and broken links, with nothing partially accepted', () => {
  let b = good();
  b.planes[0].rise = 99;
  assert.throws(() => parse(b), /Pitch/);
  b = good();
  b.planes[1].id = b.planes[0].id;
  assert.throws(() => parse(b), /duplicate planes/);
  b = good();
  b.jobs.push({ ...b.jobs[0] });
  assert.throws(() => parse(b), /duplicate jobs/);
  b = good();
  b.lines[1].id = b.lines[0].id;
  assert.throws(() => parse(b), /duplicate estimate lines/);
  b = good();
  b.priceItems[1].id = b.priceItems[0].id;
  assert.throws(() => parse(b), /duplicate price items/);
  b = good();
  b.planes[0].jobId = 'ghost';
  assert.throws(() => parse(b), /missing job/);
  b = good();
  b.lines[0].jobId = 'ghost';
  assert.throws(() => parse(b), /missing job/);
  b = good();
  b.jobs[0].client = 7;
  assert.throws(() => parse(b), /missing/);
  b = good();
  b.lines[0].qtyCenti = 'x';
  assert.throws(() => parse(b), /not a number/);
  b = good();
  b.lines[0].measure = 'bundles';
  assert.throws(() => parse(b), /does not match/);
  b = good();
  b.settings.currency = '';
  assert.throws(() => parse(b), /required/);
});

test('CSV cells neutralise spreadsheet formulas and quote specials', () => {
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell('-1'), "'-1");
  assert.equal(csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(csvCell('\tx'), "'\tx");
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell('=A,B'), '"\'=A,B"');
  assert.equal(csvCell('plain'), 'plain');
});

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\r') { /* skip */ } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  return rows;
}

test('CSV export has a consistent column count and guarded text', () => {
  const evil = makeJob({ ...job, id: 'j2', client: '=HYPERLINK("x")', address: '+1 Main', date: '2026-12-06' });
  const csv = toCSV(summarizeJobs([job, evil], planes, lines));
  const rows = parseCsv(csv);
  assert.deepEqual(rows[0], [...CSV_HEADER]);
  assert.ok(rows.every((r) => r.length === CSV_HEADER.length), 'every row has the same column count');
  const evilRow = rows.find((r) => r[3] === 'Estimate' && r[4] === 'Total' && r[1].includes('HYPERLINK'));
  assert.equal(evilRow[1], `'=HYPERLINK("x")`);
  assert.equal(evilRow[2], "'+1 Main");
  const total = rows.find((r) => r[1] === 'Dana Roe' && r[3] === 'Estimate' && r[4] === 'Total');
  assert.equal(total[13], '6533.67');
  assert.ok(rows.some((r) => r[3] === 'Plane' && r[9] === '670.82'));
  assert.ok(csv.endsWith('\r\n'));
});

test('report HTML escapes every string and carries the required wording', () => {
  assert.equal(escapeHtml(`<a href="x">&'</a>`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  const hostile = makeJob({ ...job, client: '<script>alert(1)</script>', address: '"><img src=x onerror=1>', notes: '<b>note</b>' });
  const s = summarizeJobs([hostile], planes, lines)[0];
  const html = estimateHtml(s, { ...settings, businessName: '<i>Roe</i>' }, 'en-US');
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('<b>note'));
  assert.ok(!html.includes('<i>Roe'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('Estimate, not an invoice'));
  assert.ok(html.includes('2027-01-04'));
  assert.ok(html.includes('$6,533.67'));
  assert.ok(html.includes('price to be confirmed'));
  assert.ok(html.includes('670.82 sq ft'));
});
