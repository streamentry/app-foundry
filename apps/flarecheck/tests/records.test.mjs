import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STARTER_TEMPLATE } from '../src/domain/checklist.ts';
import { toCSV, CSV_HEADER } from '../src/domain/csv.ts';
import { finishInspection, makeInspection, makeResult } from '../src/domain/inspection.ts';
import { buildReportHtml, REPORT_STATEMENT } from '../src/domain/report.ts';
import { planReminders } from '../src/domain/reminders.ts';
import {
  describeDue, DUE_SOON_DAYS, lastFinished, makeSite, parseInterval, siteDue, summarizeSites,
} from '../src/domain/site.ts';
import { BACKUP_FORMAT, makeBackup, parseBackup } from '../src/domain/backup.ts';

const site = (id, months = 12, name = `Site ${id}`) => makeSite({ id, name, address: '1 Main St', contact: 'Pat', intervalMonths: months, notes: '' });
const sections = [{ id: 's1', title: 'Extinguishers', items: [{ id: 'a', text: 'Present' }, { id: 'b', text: 'Gauges' }] }];
const insp = (id, siteId, date, status = 'finished') => makeInspection({
  id, siteId, templateName: 'Walk', sections, date, inspector: 'R. Ito', status, finishedOn: status === 'finished' ? date : null,
});
const res = (inspectionId, itemKey, result, severity = null, note = '') => makeResult({ inspectionId, itemKey, result, severity, note });

test('site validation and strict interval parsing', () => {
  assert.throws(() => makeSite({ ...site('x'), name: ' ' }), /Site name is required/);
  assert.throws(() => makeSite({ ...site('x'), intervalMonths: 0 }), /interval/);
  assert.throws(() => makeSite({ ...site('x'), intervalMonths: 121 }), /interval/);
  assert.throws(() => makeSite({ ...site('x'), intervalMonths: 1.5 }), /interval/);
  assert.equal(parseInterval('12'), 12);
  assert.equal(parseInterval(' 6 '), 6);
  for (const bad of ['', '0', '121', '1.5', '-3', '1e2', '12 months']) assert.equal(parseInterval(bad), null, bad);
});

test('next due is last finished date plus the interval; drafts do not count', () => {
  const s = site('s', 12);
  const list = [insp('i1', 's', '2025-01-15'), insp('i2', 's', '2026-01-15'), insp('i3', 's', '2026-06-01', 'draft'), insp('i4', 'other', '2026-11-01')];
  assert.equal(lastFinished('s', list)?.id, 'i2');
  const due = siteDue(s, list, '2026-12-05');
  assert.equal(due.nextDue, '2027-01-15');
  assert.equal(due.daysLeft, 41);
  assert.equal(due.status, 'scheduled');
  assert.equal(describeDue(due), 'Due 2027-01-15, in 41 days');
});

test('due status thresholds: overdue, due soon at 30 days, scheduled at 31, and none', () => {
  assert.equal(DUE_SOON_DAYS, 30);
  const base = [insp('i', 's', '2026-01-15')];
  assert.equal(siteDue(site('s', 10), base, '2026-12-05').status, 'overdue');
  assert.equal(siteDue(site('s', 10), base, '2026-12-05').daysLeft, -20);
  assert.equal(describeDue(siteDue(site('s', 10), base, '2026-12-05')), 'Overdue by 20 days (was due 2026-11-15)');
  assert.equal(siteDue(site('s', 11), base, '2026-12-05').status, 'dueSoon');
  assert.equal(siteDue(site('s', 11), base, '2026-12-05').daysLeft, 10);
  assert.equal(siteDue(site('s', 11), base, '2026-12-15').daysLeft, 0);
  assert.equal(describeDue(siteDue(site('s', 11), base, '2026-12-15')), 'Due today (2026-12-15)');
  assert.equal(siteDue(site('s', 11), base, '2026-11-15').daysLeft, 30);
  assert.equal(siteDue(site('s', 11), base, '2026-11-15').status, 'dueSoon');
  assert.equal(siteDue(site('s', 11), base, '2026-11-14').status, 'scheduled');
  const none = siteDue(site('s'), [], '2026-12-05');
  assert.equal(none.status, 'none');
  assert.equal(describeDue(none), 'No inspection recorded yet');
  assert.equal(siteDue(site('s', 1), [insp('i', 's', '2026-01-31')], '2026-02-01').nextDue, '2026-02-28');
});

test('summaries order by urgency and count open deficiencies and drafts', () => {
  const sites = [site('a', 12, 'Alpha'), site('b', 10, 'Bravo'), site('c', 11, 'Charlie'), site('d', 12, 'Delta')];
  const inspections = [insp('ia', 'a', '2026-06-01'), insp('ib', 'b', '2026-01-15'), insp('ic', 'c', '2026-01-15'), insp('idr', 'd', '2026-12-04', 'draft')];
  const open = { id: 'x', siteId: 'b', inspectionId: 'ib', itemKey: 'a', sectionTitle: 'S', itemText: 'T', severity: 'minor', note: '', foundOn: '2026-01-15', correctedOn: null, correctionNote: '' };
  const closed = { ...open, id: 'y', correctedOn: '2026-02-01' };
  const out = summarizeSites(sites, inspections, [open, closed], '2026-12-05');
  assert.deepEqual(out.map((s) => s.site.id), ['b', 'c', 'a', 'd']);
  assert.deepEqual(out.map((s) => s.due.status), ['overdue', 'dueSoon', 'scheduled', 'none']);
  assert.equal(out[0].openDeficiencies, 1);
  assert.equal(out[3].draft?.id, 'idr');
  assert.equal(out[1].draft, null);
});

test('reminder plan: 14 days before and on the due date, never in the past, skips unscheduled sites', () => {
  const sites = [site('a', 12), site('b', 11), site('c', 12)];
  const inspections = [insp('ia', 'a', '2026-01-15'), insp('ib', 'b', '2026-01-15')];
  const plan = planReminders(sites, inspections, '2026-12-05');
  assert.deepEqual(plan.map((r) => [r.siteId, r.key, r.on]), [
    ['b', 'due-0', '2026-12-15'], ['a', 'due-14', '2027-01-01'], ['a', 'due-0', '2027-01-15'],
  ]);
  assert.equal(plan[0].title, 'Site b: inspection due today');
  assert.equal(plan[1].title, 'Site a: inspection due in 14 days');
  assert.match(plan[1].body, /12-month interval.*2027-01-15/);
  assert.deepEqual(planReminders(sites, inspections, '2027-02-01').map((r) => r.siteId), []);
});

function fixture() {
  const s = site('s1');
  const draftInspection = insp('i1', 's1', '2026-12-01', 'draft');
  const results = [res('i1', 'a', 'pass'), res('i1', 'b', 'deficient', 'major', '=HYPERLINK("x")')];
  const { inspection, deficiencies } = finishInspection(draftInspection, results, '2026-12-01');
  const template = STARTER_TEMPLATE;
  return { s, inspection, results, deficiencies, template };
}

test('CSV has one row per item, shows Not checked, and neutralises formulas', () => {
  const { s, inspection, deficiencies } = fixture();
  const results = [res('i1', 'b', 'deficient', 'major', '=HYPERLINK("x")')];
  const csv = toCSV([{ ...s, name: '+Site' }], [inspection, insp('d', 's1', '2026-12-02', 'draft')], results, deficiencies);
  const lines = csv.trimEnd().split('\r\n');
  assert.equal(lines[0], CSV_HEADER.join(','));
  assert.equal(lines.length, 3);
  assert.ok(lines[1].startsWith("'+Site,1 Main St,2026-12-01,R. Ito,Walk,Extinguishers,Present,Not checked,"));
  assert.ok(lines[2].includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(lines[2].includes(',Deficient,Major,'));
  assert.ok(lines[2].includes(',Open,'));
  assert.ok(csv.endsWith('\r\n'));
});

test('report HTML escapes every interpolated string and states findings are the inspector\'s', () => {
  const { s, inspection, deficiencies } = fixture();
  const evil = '<script>alert(1)</script>';
  const html = buildReportHtml({
    site: { ...s, name: evil, address: '"quoted" & more' },
    inspection: { ...inspection, inspector: evil },
    results: [res('i1', 'b', 'deficient', 'major', evil)],
    deficiencies: [{ ...deficiencies[0], note: evil, itemText: evil }],
  });
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('&quot;quoted&quot; &amp; more'));
  assert.ok(html.includes('Findings recorded by the inspector'));
  assert.ok(html.includes(REPORT_STATEMENT));
  assert.ok(html.includes('Not checked'));
  assert.ok(html.includes('>Major<'));
  assert.ok(!/compliant|passes inspection|certified/i.test(html.replace(REPORT_STATEMENT, '')));
  assert.ok(buildReportHtml({ site: s, inspection, results: [], deficiencies: [] }).includes('No deficiencies were recorded.'));
});

test('backup round-trips the whole collection', () => {
  const { s, inspection, results, deficiencies } = fixture();
  const draftInspection = insp('i2', 's1', '2026-12-03', 'draft');
  const backup = makeBackup([s], [STARTER_TEMPLATE], [inspection, draftInspection], [...results, res('i2', 'a', 'na')], deficiencies, new Date('2026-12-05T10:00:00Z'));
  assert.equal(backup.format, BACKUP_FORMAT);
  const round = parseBackup(JSON.stringify(backup));
  assert.deepEqual(round.sites, backup.sites);
  assert.deepEqual(round.templates, backup.templates);
  assert.deepEqual(round.inspections, backup.inspections);
  assert.deepEqual(round.results, backup.results);
  assert.deepEqual(round.deficiencies, backup.deficiencies);
  assert.equal(round.exportedAt, '2026-12-05T10:00:00.000Z');
});

function raw() {
  const { s, inspection, results, deficiencies } = fixture();
  return JSON.parse(JSON.stringify(makeBackup([s], [STARTER_TEMPLATE], [inspection], results, deficiencies, new Date())));
}
const reject = (mutate, pattern) => {
  const b = raw();
  mutate(b);
  assert.throws(() => parseBackup(JSON.stringify(b)), pattern);
};

test('backup rejects wrong format, version, shape and malformed JSON', () => {
  assert.throws(() => parseBackup('nope'), /not a FlareCheck backup/);
  assert.throws(() => parseBackup('[]'), /not valid/);
  reject((b) => { b.format = 'other'; }, /not a FlareCheck backup/);
  reject((b) => { b.version = 2; }, /newer version/);
  reject((b) => { b.version = 0; }, /not supported/);
  reject((b) => { delete b.results; }, /incomplete/);
  reject((b) => { b.sites[0].intervalMonths = '12'; }, /not a number/);
  reject((b) => { b.sites[0].name = ''; }, /required/);
  reject((b) => { b.results[0].result = 'maybe'; }, /Result is not valid/);
  reject((b) => { b.results[1].severity = 'severe'; }, /Severity is not valid/);
  reject((b) => { b.inspections[0].date = '2026-02-30'; }, /does not exist/);
});

test('backup rejects duplicate ids and broken foreign keys', () => {
  reject((b) => { b.sites.push(b.sites[0]); }, /duplicate site ids/);
  reject((b) => { b.templates.push(b.templates[0]); }, /duplicate checklist ids/);
  reject((b) => { b.results.push(b.results[0]); }, /duplicate results/);
  reject((b) => { b.inspections[0].siteId = 'ghost'; }, /site that is not in the backup/);
  reject((b) => { b.results[0].inspectionId = 'ghost'; }, /inspection that is not in the backup/);
  reject((b) => { b.results[0].itemKey = 'ghost'; }, /not on its checklist/);
});

test('backup rejects deficiencies that do not match a finished inspection', () => {
  reject((b) => { b.deficiencies[0].siteId = 'other'; }, /wrong site/);
  reject((b) => { b.deficiencies[0].severity = 'minor'; }, /does not match its inspection result/);
  reject((b) => { b.deficiencies[0].itemKey = 'a'; b.deficiencies[0].id = 'i1:a'; }, /does not match its inspection result/);
  reject((b) => { b.deficiencies[0].foundOn = '2026-11-01'; }, /does not match its inspection/);
  reject((b) => { b.deficiencies[0].correctedOn = '2026-01-01'; }, /before it was found/);
  reject((b) => { b.deficiencies = []; }, /missing a deficiency/);
  reject((b) => { b.inspections[0].status = 'draft'; b.inspections[0].finishedOn = null; }, /finished inspection/);
  reject((b) => { b.inspections[0].finishedOn = null; }, /finish date/);
});

test('backup size limits are enforced', () => {
  reject((b) => { b.sites = Array.from({ length: 501 }, (_, n) => ({ ...b.sites[0], id: `s${n}` })); }, /too many sites/);
});
