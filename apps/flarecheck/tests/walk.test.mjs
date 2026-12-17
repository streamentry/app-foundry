import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, addMonths, assertDateKey, daysBetween } from '../src/domain/dates.ts';
import { csvCell, escapeHtml, newId } from '../src/domain/text.ts';
import {
  addItem,
  addSection,
  countItems,
  duplicateTemplate,
  flattenItems,
  makeSections,
  makeTemplate,
  moveAt,
  moveItem,
  removeItem,
  removeSection,
  renameSection,
  setItemText,
  STARTER_TEMPLATE,
} from '../src/domain/checklist.ts';
import {
  answerItem,
  carriedForward,
  countDeficiencies,
  correctDeficiency,
  describeDeficiencyAge,
  describeProgress,
  assertEditable,
  filterDeficiencies,
  finishInspection,
  makeInspection,
  makeResult,
  nextUnansweredIndex,
  progress,
  reopenDeficiency,
  sortDeficiencies,
} from '../src/domain/inspection.ts';

const sections = [
  {
    id: 's1',
    title: 'Extinguishers',
    items: [
      { id: 'a', text: 'Present' },
      { id: 'b', text: 'Gauges normal' },
    ],
  },
  {
    id: 's2',
    title: 'Alarm panel',
    items: [
      { id: 'c', text: 'Panel normal' },
      { id: 'd', text: 'No trouble' },
    ],
  },
];
const draft = makeInspection({
  id: 'i1',
  siteId: 'site1',
  templateName: 'Walk',
  sections,
  date: '2026-12-01',
  inspector: 'R. Ito',
  status: 'draft',
  finishedOn: null,
});
const res = (key, result, severity = null, note = '') =>
  makeResult({ inspectionId: 'i1', itemKey: key, result, severity, note });

test('dates: validation, day counts and month clamping', () => {
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.throws(() => assertDateKey('2026-1-01'), RangeError);
  assert.equal(assertDateKey('2028-02-29'), '2028-02-29');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2027-11-30', 3), '2028-02-29');
  assert.equal(addMonths('2026-12-15', 12), '2027-12-15');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-12-05', '2027-01-15'), 41);
  assert.equal(daysBetween('2026-12-31', '2026-12-01'), -30);
});

test('text helpers: ids, CSV guard and HTML escaping', () => {
  assert.notEqual(
    newId('x', 1, () => 0.1),
    newId('x', 1, () => 0.2),
  );
  for (const lead of ['=1+1', '+SUM(A1)', '-2', '@cmd', '\tx', '\rx'])
    assert.equal(csvCell(lead), lead.includes('\r') ? `"'${lead}"` : `'${lead}`);
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(
    escapeHtml(`<img src=x onerror="a('b')">&`),
    '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;',
  );
});

test('starter template has the nine generic headings, 30 items and no code citations', () => {
  const t = makeTemplate(STARTER_TEMPLATE);
  assert.deepEqual(
    t.sections.map((s) => s.title),
    [
      'Extinguishers',
      'Exit signs and lighting',
      'Emergency lighting',
      'Alarm panel',
      'Sprinkler and standpipe',
      'Fire doors',
      'Egress paths',
      'Kitchen hood',
      'Housekeeping',
    ],
  );
  assert.equal(countItems(t.sections), 30);
  assert.equal(new Set(flattenItems(t.sections).map((i) => i.key)).size, 30);
  const text = JSON.stringify(t);
  assert.ok(!/nfpa|\bnec\b|section \d|§|code compliant|astm|\bul \d/i.test(text));
});

test('checklist validation: required text, bounds and unique ids', () => {
  assert.throws(() => makeSections([]), /at least one section/);
  assert.throws(() => makeSections([{ id: 'x', title: 'T', items: [] }]), /at least one item/);
  assert.throws(
    () => makeSections([{ id: 'x', title: ' ', items: [{ id: 'i', text: 'a' }] }]),
    /Section title is required/,
  );
  assert.throws(
    () => makeSections([{ id: 'x', title: 'T', items: [{ id: 'i', text: '' }] }]),
    /Item text is required/,
  );
  assert.throws(
    () => makeSections([{ id: 'x', title: 'T', items: [{ id: 'x', text: 'a' }] }]),
    /unique/,
  );
  assert.throws(
    () =>
      makeSections([
        {
          id: 'x',
          title: 'T',
          items: [
            { id: 'i', text: 'a' },
            { id: 'i', text: 'b' },
          ],
        },
      ]),
    /unique/,
  );
  assert.throws(
    () => makeSections([{ id: 'x', title: 'T', items: [{ id: 'i', text: 'a'.repeat(201) }] }]),
    /200 characters/,
  );
  const many = Array.from({ length: 31 }, (_, n) => ({
    id: `s${n}`,
    title: 'T',
    items: [{ id: `i${n}`, text: 'a' }],
  }));
  assert.throws(() => makeSections(many), /at most 30 sections/);
});

test('checklist editing helpers return new arrays and never mutate', () => {
  const frozen = JSON.parse(JSON.stringify(sections));
  const added = addItem(sections, 0, 'z');
  assert.equal(added[0].items.length, 3);
  assert.equal(sections[0].items.length, 2);
  assert.equal(setItemText(sections, 1, 0, 'Panel ok')[1].items[0].text, 'Panel ok');
  assert.equal(renameSection(sections, 1, 'Panel')[1].title, 'Panel');
  assert.deepEqual(
    removeItem(sections, 0, 0)[0].items.map((i) => i.id),
    ['b'],
  );
  assert.deepEqual(
    moveItem(sections, 0, 1, -1)[0].items.map((i) => i.id),
    ['b', 'a'],
  );
  assert.deepEqual(
    moveItem(sections, 0, 0, -1)[0].items.map((i) => i.id),
    ['a', 'b'],
  );
  assert.deepEqual(moveAt([1, 2, 3], 0, 1), [2, 1, 3]);
  assert.deepEqual(moveAt([1, 2, 3], 2, 1), [1, 2, 3]);
  assert.equal(removeSection(sections, 0).length, 1);
  const withNew = addSection(sections, 'New', 'sec-n', 'it-n');
  assert.deepEqual(withNew[2], { id: 'sec-n', title: 'New', items: [{ id: 'it-n', text: '' }] });
  assert.deepEqual(sections, frozen);
});

test('duplicating a template gives fresh ids and the same text', () => {
  const copy = duplicateTemplate(STARTER_TEMPLATE, 'tpl_copy');
  assert.equal(copy.name, 'General building walk copy');
  const original = new Set(flattenItems(STARTER_TEMPLATE.sections).map((i) => i.key));
  assert.ok(flattenItems(copy.sections).every((i) => !original.has(i.key)));
  assert.deepEqual(
    flattenItems(copy.sections).map((i) => i.text),
    flattenItems(STARTER_TEMPLATE.sections).map((i) => i.text),
  );
});

test('results: deficient needs a severity; other results carry none', () => {
  assert.throws(() => res('a', 'deficient', null), /severity/);
  assert.throws(() => res('a', 'pass', 'minor'), /Only a deficient/);
  assert.throws(() => res('a', 'na', null, 'note'), /Only a deficient/);
  assert.throws(
    () =>
      makeResult({ inspectionId: 'i1', itemKey: 'a', result: 'maybe', severity: null, note: '' }),
    /not valid/,
  );
  assert.throws(() => res('a', 'deficient', 'minor', 'n'.repeat(501)), /500 characters/);
  assert.deepEqual(res('a', 'deficient', 'critical', ' Leak '), {
    inspectionId: 'i1',
    itemKey: 'a',
    result: 'deficient',
    severity: 'critical',
    note: 'Leak',
  });
});

test('answerItem: new deficient starts minor, keeps earlier details, other answers clear them', () => {
  const d = answerItem('i1', 'a', 'deficient');
  assert.equal(d.severity, 'minor');
  const detailed = res('a', 'deficient', 'major', 'Gauge in red');
  assert.deepEqual(answerItem('i1', 'a', 'deficient', detailed), detailed);
  const passed = answerItem('i1', 'a', 'pass', detailed);
  assert.equal(passed.severity, null);
  assert.equal(passed.note, '');
  assert.equal(answerItem('i1', 'a', 'na', detailed).result, 'na');
});

test('progress counts only items on the snapshot and reports not checked', () => {
  const results = [
    res('a', 'pass'),
    res('b', 'deficient', 'major', 'x'),
    res('c', 'na'),
    res('ghost', 'pass'),
  ];
  const p = progress(draft, results);
  assert.deepEqual(
    {
      total: p.total,
      answered: p.answered,
      pass: p.pass,
      deficient: p.deficient,
      na: p.na,
      notChecked: p.notChecked,
    },
    { total: 4, answered: 3, pass: 1, deficient: 1, na: 1, notChecked: 1 },
  );
  assert.deepEqual(p.bySeverity, { minor: 0, major: 1, critical: 0 });
  assert.equal(describeProgress(p), '3 of 4 answered');
  assert.equal(progress(draft, []).notChecked, 4);
});

test('nextUnansweredIndex moves forward, wraps, and ends with null', () => {
  const items = flattenItems(sections);
  assert.equal(nextUnansweredIndex(items, [], null), 0);
  assert.equal(nextUnansweredIndex(items, [res('a', 'pass')], 'a'), 1);
  assert.equal(
    nextUnansweredIndex(items, [res('a', 'pass'), res('b', 'pass'), res('d', 'pass')], 'b'),
    2,
  );
  assert.equal(
    nextUnansweredIndex(items, [res('b', 'pass'), res('c', 'pass'), res('d', 'pass')], 'd'),
    0,
  );
  assert.equal(
    nextUnansweredIndex(
      items,
      ['a', 'b', 'c', 'd'].map((k) => res(k, 'pass')),
      'd',
    ),
    null,
  );
});

test('inspection validation: dates, status and finish date agree', () => {
  assert.throws(() => makeInspection({ ...draft, date: '2026-13-01' }), RangeError);
  assert.throws(
    () => makeInspection({ ...draft, status: 'finished', finishedOn: null }),
    /finish date/,
  );
  assert.throws(() => makeInspection({ ...draft, finishedOn: '2026-12-02' }), /no finish date/);
  assert.throws(() => makeInspection({ ...draft, status: 'archived' }), /status/);
  assert.throws(() => makeInspection({ ...draft, siteId: ' ' }), /required/);
  assert.equal(makeInspection({ ...draft, inspector: '' }).inspector, '');
});

test('finishing derives one deficiency per deficient result and leaves the rest not checked', () => {
  const results = [
    res('a', 'pass'),
    res('b', 'deficient', 'critical', 'Valve shut'),
    res('c', 'deficient', 'minor', ''),
  ];
  const { inspection, deficiencies } = finishInspection(draft, results, '2026-12-02');
  assert.equal(inspection.status, 'finished');
  assert.equal(inspection.finishedOn, '2026-12-02');
  assert.equal(draft.status, 'draft');
  assert.equal(deficiencies.length, 2);
  assert.deepEqual(deficiencies[0], {
    id: 'i1:b',
    siteId: 'site1',
    inspectionId: 'i1',
    itemKey: 'b',
    sectionTitle: 'Extinguishers',
    itemText: 'Gauges normal',
    severity: 'critical',
    note: 'Valve shut',
    foundOn: '2026-12-01',
    correctedOn: null,
    correctionNote: '',
  });
  assert.equal(deficiencies[1].sectionTitle, 'Alarm panel');
  assert.equal(progress(inspection, results).notChecked, 1);
});

test('a finished inspection cannot be finished again or edited', () => {
  const { inspection } = finishInspection(draft, [], '2026-12-02');
  assert.throws(() => finishInspection(inspection, [], '2026-12-03'), /already finished/);
  assert.throws(() => assertEditable(inspection), /cannot be changed/);
  assert.doesNotThrow(() => assertEditable(draft));
});

test('correcting a deficiency records date and note; history is kept', () => {
  const { deficiencies } = finishInspection(
    draft,
    [res('b', 'deficient', 'major', 'x')],
    '2026-12-01',
  );
  const [open] = deficiencies;
  const fixed = correctDeficiency(open, '2026-12-04', ' Valve opened ', '2026-12-05');
  assert.equal(fixed.correctedOn, '2026-12-04');
  assert.equal(fixed.correctionNote, 'Valve opened');
  assert.equal(fixed.foundOn, '2026-12-01');
  assert.equal(open.correctedOn, null);
  assert.throws(() => correctDeficiency(open, '2026-11-30', '', '2026-12-05'), /before/);
  assert.throws(() => correctDeficiency(open, '2026-12-06', '', '2026-12-05'), /future/);
  assert.equal(reopenDeficiency(fixed).correctedOn, null);
  assert.equal(describeDeficiencyAge(open), 'Found 2026-12-01, still open');
  assert.equal(describeDeficiencyAge(fixed), 'Found 2026-12-01, corrected 2026-12-04');
});

test('deficiencies sort critical first, then oldest; carry-forward matches the same item at the same site', () => {
  const mk = (id, severity, foundOn, extra = {}) => ({
    id,
    siteId: 'site1',
    inspectionId: 'i0',
    itemKey: id,
    sectionTitle: 'S',
    itemText: `Item ${id}`,
    severity,
    note: '',
    foundOn,
    correctedOn: null,
    correctionNote: '',
    ...extra,
  });
  const list = [
    mk('m1', 'minor', '2026-01-01'),
    mk('c2', 'critical', '2026-05-01'),
    mk('c1', 'critical', '2026-02-01'),
    mk('j1', 'major', '2026-01-01'),
  ];
  assert.deepEqual(
    sortDeficiencies(list).map((d) => d.id),
    ['c1', 'c2', 'j1', 'm1'],
  );
  const open = [
    mk('x', 'minor', '2026-01-01', { itemKey: 'old-key', itemText: '  Gauges   NORMAL ' }),
  ];
  assert.equal(carriedForward(open, 'site1', { key: 'b', text: 'Gauges normal' })?.id, 'x');
  assert.equal(carriedForward(open, 'site1', { key: 'old-key', text: 'Renamed' })?.id, 'x');
  assert.equal(carriedForward(open, 'site2', { key: 'b', text: 'Gauges normal' }), null);
  assert.equal(
    carriedForward([mk('x', 'minor', '2026-01-01', { correctedOn: '2026-02-01' })], 'site1', {
      key: 'x',
      text: 'Item x',
    }),
    null,
  );
});

test('deficiency counts and severity filters preserve worst-first order', () => {
  const mk = (id, severity, foundOn) => ({
    id,
    siteId: 'site1',
    inspectionId: 'i0',
    itemKey: id,
    sectionTitle: 'S',
    itemText: `Item ${id}`,
    severity,
    note: '',
    foundOn,
    correctedOn: null,
    correctionNote: '',
  });
  const list = sortDeficiencies([
    mk('m1', 'minor', '2026-01-01'),
    mk('c2', 'critical', '2026-05-01'),
    mk('c1', 'critical', '2026-02-01'),
    mk('j1', 'major', '2026-01-01'),
  ]);
  assert.deepEqual(countDeficiencies(list), { all: 4, critical: 2, major: 1, minor: 1 });
  assert.deepEqual(countDeficiencies([]), { all: 0, critical: 0, major: 0, minor: 0 });
  assert.deepEqual(
    filterDeficiencies(list, 'all').map((d) => d.id),
    ['c1', 'c2', 'j1', 'm1'],
  );
  assert.deepEqual(
    filterDeficiencies(list, 'critical').map((d) => d.id),
    ['c1', 'c2'],
  );
  assert.deepEqual(
    filterDeficiencies(list, 'major').map((d) => d.id),
    ['j1'],
  );
  assert.deepEqual(
    filterDeficiencies(list, 'minor').map((d) => d.id),
    ['m1'],
  );
  assert.deepEqual(
    filterDeficiencies(list, 'critical'),
    list.filter((d) => d.severity === 'critical'),
  );
  assert.notEqual(filterDeficiencies(list, 'all'), list);
  assert.deepEqual(
    list.map((d) => d.id),
    ['c1', 'c2', 'j1', 'm1'],
  );
});
