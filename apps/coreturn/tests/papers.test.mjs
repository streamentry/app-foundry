import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coresCsv } from '../src/logic/csv.ts';
import { MOST_LETTERS, readBackup, writeBackup } from '../src/logic/backup.ts';
import { USUAL } from '../src/logic/prefs.ts';
import { EMPTY_SHOP, handOver, saveCore } from '../src/logic/shop.ts';
import { statement } from '../src/logic/statement.ts';
import { busyShop, COIN, draft, find, must, TODAY } from './support/shop.mjs';

const say = (shop, id = 'north', business = 'Ortiz Mobile Repair') =>
  statement({ shop, supplierId: id, today: TODAY, coin: COIN, business });

test('a statement lists what is unpaid with day, receipt and reference', () => {
  assert.equal(
    say(busyShop()),
    [
      'Core returns: Northside Parts',
      'From Ortiz Mobile Repair, 25 Dec 2026',
      '',
      'Returned, credit not seen yet',
      '- Steering rack: $120.00. Returned 2 Dec 2026, receipt 4471, reference CR-88',
      'Open: $120.00',
      '',
      'Credited for less than the charge, last 12 months',
      '- Turbo: $150.00 of $200.00. Returned 5 Oct 2026, receipt 4471',
      'Difference: $50.00',
    ].join('\n'),
  );
});

test('a statement with nothing open says so', () => {
  assert.equal(
    say(busyShop(), 'mill', ''),
    [
      'Core returns: Mill Road Auto',
      '25 Dec 2026',
      '',
      'No returned core is waiting for a credit.',
    ].join('\n'),
  );
});

test('job notes and supplier notes never reach a statement', () => {
  let s = busyShop();
  s = { ...s, suppliers: s.suppliers.map((x) => ({ ...x, note: 'ask for Dave' })) };
  s = must(handOver(s, ['sta'], TODAY, '', TODAY));
  const text = say(s);
  assert.match(text, /Starter/);
  assert.doesNotMatch(text, /Ortiz,|White van|Dave/);
});

test('the CSV has one line per core with plain figures and ISO days', () => {
  const lines = coresCsv(busyShop(), COIN).split('\r\n');
  assert.equal(lines.length, 7);
  assert.equal(
    lines[0],
    '"Supplier","Part","Vehicle or job","Receipt","Bought","Return by","Core charge","Currency","Step","In the van","Handed over","Credit reference","Closed","Credited","Lost because","Note"',
  );
  assert.ok(
    lines.includes(
      '"Northside Parts","Turbo","","4471","2026-10-01","2026-10-31","200.00","$","Credited","2026-10-02","2026-10-05","","2026-10-20","150.00","",""',
    ),
  );
  assert.ok(lines.some((l) => l.includes('"Lost"') && l.includes('"Window missed"')));
});

test('no typed text can become a formula in a spreadsheet', () => {
  const bad = ['=1+1', '+1', '-1', '@SUM(A1)', '\t=1', ' =1', '\n=1', '＝1'];
  for (const text of bad) {
    // Straight into the shop, past the trimming of the form, as a restored file could.
    const base = busyShop();
    const s = { ...base, cores: [{ ...find(base, 'alt'), job: text, receipt: text }] };
    const line = coresCsv(s, COIN).split('\r\n').slice(1).join('\r\n');
    assert.ok(line.includes(`"'${text}"`), JSON.stringify(text));
  }
  const quoted = must(saveCore(EMPTY_WITH(), draft({ part: 'Rack "left", used' }), 'job', TODAY));
  assert.ok(coresCsv(quoted, COIN).includes('"Rack ""left"", used"'));
});
const EMPTY_WITH = () => ({ ...EMPTY_SHOP, suppliers: busyShop().suppliers });

const doc = () => JSON.parse(writeBackup(busyShop(), USUAL, 1_766_000_000_000));
const reads = (d) => readBackup(typeof d === 'string' ? d : JSON.stringify(d));

test('a formula cannot hide behind a semicolon inside a cell', () => {
  const base = busyShop();
  const line = (job) =>
    coresCsv({ ...base, cores: [{ ...find(base, 'alt'), job }] }, COIN).split('\r\n')[1];
  assert.ok(line('Golf;=1+1').includes(`"Golf;'=1+1"`));
  assert.ok(line('a; @SUM(A1);-2').includes(`"a; '@SUM(A1);'-2"`));
  assert.ok(line('Golf; blue').includes('"Golf; blue"'));
});

test('a backup comes back exactly as it was', () => {
  const r = reads(doc());
  assert.ok(r.ok);
  assert.deepEqual(r.shop, busyShop());
  assert.deepEqual(r.prefs, USUAL);
  assert.equal(r.savedAt, 1_766_000_000_000);
});

test('another file, a cut-off file and a newer one are told apart', () => {
  assert.equal(reads('{"app":').why, 'not-a-backup');
  assert.equal(reads('[]').why, 'not-a-backup');
  assert.equal(reads({ ...doc(), app: 'crateback' }).why, 'not-a-backup');
  assert.equal(reads({ ...doc(), format: 2 }).why, 'newer');
  assert.equal(reads({ ...doc(), format: 'x' }).why, 'damaged');
  assert.equal(reads(' '.repeat(MOST_LETTERS + 1)).why, 'too-big');
});

test('one wrong record refuses the whole file', () => {
  const broken = (work) => {
    const d = doc();
    work(d);
    const r = reads(d);
    return r.ok ? 'ok' : r.why;
  };
  const cases = {
    'unknown supplier': (d) => (d.cores[0].supplierId = 'nobody'),
    'two cores with one id': (d) => d.cores.push({ ...d.cores[0] }),
    'two suppliers with one id': (d) => d.suppliers.push({ ...d.suppliers[0], name: 'Third' }),
    'two suppliers with one name': (d) =>
      d.suppliers.push({ ...d.suppliers[0], id: 'x', name: 'NORTHSIDE PARTS' }),
    'half a cent': (d) => (d.cores[0].charge = 45.5),
    'a charge as text': (d) => (d.cores[0].charge = '4500'),
    'a negative charge': (d) => (d.cores[0].charge = -1),
    'a day that does not exist': (d) => (d.cores[0].bought = '2026-02-30'),
    'returned before it was bought': (d) =>
      (d.cores.find((c) => c.id === 'rac').returned = '2026-11-01'),
    'returned but never pulled': (d) => (d.cores.find((c) => c.id === 'rac').pulled = null),
    'credited but never returned': (d) => (d.cores.find((c) => c.id === 'tur').returned = null),
    'credited above the charge': (d) => (d.cores.find((c) => c.id === 'tur').end.amount = 20001),
    'an unknown ending': (d) => (d.cores.find((c) => c.id === 'tur').end.kind = 'sold'),
    'an unknown reason': (d) => (d.cores.find((c) => c.id === 'bat').end.why = 'aliens'),
    'a missing part': (d) => delete d.cores[0].part,
    'cores that are no list': (d) => (d.cores = {}),
    'settings that make no sense': (d) => (d.prefs.warnDays = 0),
    'a currency mark with digits': (d) => (d.prefs.coin.symbol = '12'),
  };
  for (const [name, work] of Object.entries(cases)) assert.equal(broken(work), 'damaged', name);
  assert.equal(
    broken(() => undefined),
    'ok',
  );
});

test('fields the app does not know are left behind', () => {
  const d = doc();
  d.cores[0].extra = '<script>';
  d.suppliers[0].__proto__x = 1;
  const r = reads(d);
  assert.ok(r.ok);
  assert.deepEqual(r.shop, busyShop());
});
