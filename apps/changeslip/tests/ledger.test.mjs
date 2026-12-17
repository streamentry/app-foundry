import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assertNumberIntegrity,
  buildLedger,
  countsTowardSum,
  createChangeOrder,
  deleteDraft,
  deletedLabel,
  filterProjects,
  summarizeProject,
  totalsOf,
  voidChangeOrder,
} from '../src/domain/index.ts';
import {
  approval,
  approved,
  draft,
  line,
  project,
  rejected,
  sampleInput,
  sent,
  TODAY,
} from './helpers.mjs';

const at = (n, make, extra = {}) => ({ ...make({ id: `c${n}`, ...extra }), number: n });

test('totals: subtotal, tax and total use integer cents', () => {
  const t = totalsOf(draft());
  assert.equal(t.subtotal, 30_500); // 300.00 + 5.00 (499.5 rounds up)
  assert.equal(t.tax, 2_516); // 8.25% of 305.00 = 25.1625
  assert.equal(t.total, 33_016);
  assert.equal(t.signed, 33_016);
});

test('credit change orders mirror the charge exactly and reduce the sum', () => {
  const t = totalsOf(draft({ isCredit: true }));
  assert.equal(t.total, 33_016);
  assert.equal(t.signed, -33_016);
  assert.equal(totalsOf(draft({ taxBps: 0 })).tax, 0);
});

test('tax is not added line by line', () => {
  // Three lines of $0.01 at 8.25%: per-line tax would be 0, tax on the 0.03 subtotal is 0.0025 -> 0 as well,
  // but 3 lines of 0.10 give 0.30 subtotal, tax 0.02475 -> 2 cents, whereas per-line would round each to 0.
  const lines = [line('a', 'x', 100, 10), line('b', 'y', 100, 10), line('c', 'z', 100, 10)];
  const t = totalsOf({ lines, taxBps: 825, isCredit: false });
  assert.equal(t.subtotal, 30);
  assert.equal(t.tax, 2);
});

test('revised sum = original + approved only; pending = draft + sent', () => {
  const p = project(); // original 250,000.00
  const cos = [
    at(1, approved), // +330.16
    at(2, approved, {
      isCredit: true,
      taxBps: 0,
      lines: [line('k', 'Credit for tile', 100, 10_000)],
    }), // -100.00
    at(3, sent), // +330.16 pending
    at(4, draft, { lines: [line('d', 'Allowance', 100, 5_000)], taxBps: 0 }), // +50.00 pending
    at(5, rejected), // not counted
    {
      ...at(6, approved),
      ...voidChangeOrder(approved({ id: 'c6' }), TODAY, 'Duplicate'),
      number: 6,
    }, // void: not counted
  ];
  const s = summarizeProject(p, cos);
  assert.equal(s.approvedMinor, 33_016 - 10_000);
  assert.equal(s.revisedMinor, 25_000_000 + 23_016);
  assert.equal(s.sentMinor, 33_016);
  assert.equal(s.draftMinor, 5_000);
  assert.equal(s.pendingMinor, 38_016);
  assert.equal(s.pendingCount, 2);
  assert.equal(s.approvedCount, 2);
  assert.equal(s.rejectedCount, 1);
  assert.equal(s.voidCount, 1);
  assert.equal(s.approvedDays, 4); // two approved COs x 2 days
  assert.deepEqual(cos.map(countsTowardSum), [true, true, false, false, false, false]);
});

test('voiding an approved change order removes it from the revised sum', () => {
  const p = project();
  const a = approved();
  assert.equal(summarizeProject(p, [a]).revisedMinor, 25_033_016);
  assert.equal(
    summarizeProject(p, [voidChangeOrder(a, TODAY, 'Client cancelled')]).revisedMinor,
    25_000_000,
  );
});

test('summary only counts the project own change orders', () => {
  const other = { ...approved(), projectId: 'p2' };
  assert.equal(summarizeProject(project(), [other]).revisedMinor, 25_000_000);
});

test('ledger lists every number in order with running sum and deleted-draft rows', () => {
  const p = project({ nextNumber: 5 });
  const cos = [at(3, sent), at(1, approved), at(2, rejected)];
  const tomb = deleteDraft({ ...draft(), number: 4 }, TODAY);
  const rows = buildLedger(p, cos, [tomb]);
  assert.deepEqual(
    rows.map((r) => r.number),
    [1, 2, 3, 4],
  );
  assert.deepEqual(
    rows.map((r) => r.kind),
    ['co', 'co', 'co', 'deleted'],
  );
  assert.equal(rows[0].runningMinor, 25_033_016);
  assert.equal(rows[0].counted, true);
  assert.equal(rows[1].counted, false);
  assert.equal(rows[1].runningMinor, 25_033_016); // rejected adds nothing
  assert.equal(rows[2].counted, false); // sent: shown, not counted
  assert.equal(deletedLabel(4), 'CO-004 deleted draft');
});

test('number integrity rejects reused numbers and a counter that would reuse one', () => {
  const p = project({ nextNumber: 3 });
  assert.doesNotThrow(() => assertNumberIntegrity(p, [at(1, draft), at(2, draft)], []));
  assert.throws(
    () => assertNumberIntegrity(p, [at(1, draft), at(1, draft, { id: 'dup' })], []),
    /reuses a change order number/,
  );
  assert.throws(
    () =>
      assertNumberIntegrity(p, [at(2, draft)], [{ projectId: 'p1', number: 2, deletedOn: TODAY }]),
    /reuses/,
  );
  assert.throws(
    () => assertNumberIntegrity(project({ nextNumber: 2 }), [at(2, draft)], []),
    /next number/,
  );
  assert.throws(
    () =>
      assertNumberIntegrity(
        project({ nextNumber: 4 }),
        [],
        [{ projectId: 'p1', number: 4, deletedOn: TODAY }],
      ),
    /next number/,
  );
});

test('create + delete + create keeps the sequence through a whole project life', () => {
  let p = project();
  const history = [];
  const make = (id) => {
    const r = createChangeOrder(p, sampleInput({ id }), TODAY);
    p = r.project;
    history.push(r.co);
    return r.co;
  };
  make('a');
  make('b');
  const third = make('c');
  const tombstones = [deleteDraft(third, TODAY)];
  const live = history.filter((c) => c.id !== 'c');
  const fourth = make('d');
  assert.equal(fourth.number, 4);
  live.push(fourth);
  assert.doesNotThrow(() => assertNumberIntegrity(p, live, tombstones));
  assert.deepEqual(
    buildLedger(p, live, tombstones).map((r) => `${r.kind}:${r.number}`),
    ['co:1', 'co:2', 'deleted:3', 'co:4'],
  );
  assert.equal(approval.method, 'inPerson');
});

test('home project search and filters find projects by name, client, address or note, pending or changed', () => {
  const p1 = project();
  const p2 = project({
    id: 'p2',
    name: 'Oak Ridge project',
    client: 'M. Chen',
    address: '14 Pine St',
    notes: 'Insurance work',
  });
  const p3 = project({ id: 'p3', name: 'Harbor bath', client: 'S. Patel', address: '22 Bay Rd' });
  const summaries = [
    summarizeProject(p1, []),
    summarizeProject(p2, [{ ...sent({ id: 'c2' }), projectId: 'p2' }]),
    summarizeProject(p3, [{ ...approved({ id: 'c3' }), projectId: 'p3' }]),
  ];
  const names = (list) => list.map((s) => s.project.id);
  assert.deepEqual(names(filterProjects(summaries, '')), ['p1', 'p2', 'p3']);
  assert.deepEqual(names(filterProjects(summaries, '  MAPLE ')), ['p1']);
  assert.deepEqual(names(filterProjects(summaries, 'm. chen')), ['p2']);
  assert.deepEqual(names(filterProjects(summaries, '14 pine')), ['p2']);
  assert.deepEqual(names(filterProjects(summaries, 'insurance')), ['p2']);
  assert.deepEqual(names(filterProjects(summaries, 'harbor')), ['p3']);
  assert.deepEqual(names(filterProjects(summaries, '22 bay')), ['p3']);
  assert.deepEqual(names(filterProjects(summaries, '', 'pending')), ['p2']);
  assert.deepEqual(names(filterProjects(summaries, '', 'changed')), ['p3']);
  assert.deepEqual(names(filterProjects(summaries, 'patel', 'pending')), []);
  assert.deepEqual(names(filterProjects(summaries, 'oak', 'pending')), ['p2']);
  assert.deepEqual(names(filterProjects(summaries, 'zzz')), []);
});
