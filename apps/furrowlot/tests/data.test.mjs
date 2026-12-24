import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backupText, parseBackup } from '../src/domain/backup.ts';
import { dispatchesCSV, picksCSV } from '../src/domain/csv.ts';
import { EMPTY_FARM } from '../src/domain/farm.ts';
import { DEFAULT_SETTINGS, parseSettings } from '../src/domain/settings.ts';
import { createLedger } from '../src/domain/ledger.ts';
import { farmOf, pick, send } from './kit.mjs';

const D = '2026-07-15';
function sample() {
  let f = farmOf();
  f = pick(f, D, 'carrot', 'b1', 13_000);
  f = pick(f, '2026-06-30', 'kale', 'b2', 5800);
  f = send(f, D, 'carrot', 'market', 8000);
  return f;
}
/** The ledger hands crates and sent entries back in time order; the order itself carries no meaning. */
const inOrder = (f) => ({
  ...f,
  picks: [...f.picks].sort((a, b) => a.at - b.at),
  dispatches: [...f.dispatches].sort((a, b) => a.at - b.at),
});
const edit = (f, change) => {
  const doc = JSON.parse(backupText(f, new Date(0)));
  change(doc);
  return JSON.stringify(doc);
};

test('a backup restores exactly what was saved', () => {
  const f = sample();
  assert.deepEqual(parseBackup(backupText(f, new Date('2026-07-15T10:00:00Z'))), f);
  assert.deepEqual(parseBackup(backupText(EMPTY_FARM, new Date(0))), EMPTY_FARM);
});

test('a file that is not a whole, consistent backup is refused', () => {
  const f = sample();
  const bad = [
    'not json',
    '[]',
    '{}',
    edit(f, (d) => {
      d.app = 'other';
    }),
    edit(f, (d) => {
      d.version = 2;
    }),
    edit(f, (d) => {
      delete d.farm.beds;
    }),
    edit(f, (d) => {
      d.farm.picks[0].bedId = 'nowhere';
    }),
    edit(f, (d) => {
      d.farm.picks[0].cropId = 'nothing';
    }),
    edit(f, (d) => {
      d.farm.picks[0].containerId = 'bag';
    }),
    edit(f, (d) => {
      d.farm.dispatches[0].outletId = 'nobody';
    }),
    edit(f, (d) => {
      d.farm.dispatches[0].grams = 99_000;
    }),
    edit(f, (d) => {
      d.farm.dispatches[0].day = '2026-07-16';
    }),
    edit(f, (d) => {
      d.farm.picks[0].grossG = '13000';
    }),
    edit(f, (d) => {
      d.farm.picks[0].grossG = 1.5;
    }),
    edit(f, (d) => {
      d.farm.picks[0].count = 5;
    }),
    edit(f, (d) => {
      d.farm.picks[0].day = '2026-02-31';
    }),
    edit(f, (d) => {
      d.farm.picks.push(d.farm.picks[0]);
    }),
    edit(f, (d) => {
      d.farm.crops[1].code = 'CAR';
    }),
    edit(f, (d) => {
      d.farm.crops[0].code = 'carrot';
    }),
    edit(f, (d) => {
      d.farm.beds[0].name = '';
    }),
    edit(f, (d) => {
      d.farm.beds[0].lengthCm = -1;
    }),
    edit(f, (d) => {
      d.farm.outlets[0].kind = 'shop';
    }),
    edit(f, (d) => {
      d.farm.containers[0].retired = 'no';
    }),
    edit(f, (d) => {
      d.farm.beds[0] = null;
    }),
  ];
  for (const text of bad) assert.throws(() => parseBackup(text), RangeError, text.slice(0, 60));
});

test('unknown fields in a backup are dropped, not kept', () => {
  const text = edit(sample(), (d) => {
    d.farm.beds[0].__proto__ = { x: 1 };
    d.farm.beds[0].extra = 'x';
  });
  assert.equal('extra' in parseBackup(text).beds[0], false);
});

test('picks leave as one CSV row each, with the lot code and net weight', () => {
  const rows = picksCSV(sample(), 'kg').trim().split('\r\n');
  assert.equal(
    rows[0],
    'date,time,lot,crop,bed,bed_length_m,gross_kg,container,containers,tare_each_kg,net_kg',
  );
  assert.equal(rows.length, 3);
  assert.match(
    rows[1],
    /^2026-06-30,09:00,KAL-0630-2026,kale,Bed b2,15,5\.8,Green crate,1,1\.8,4$/,
  );
  assert.match(
    rows[2],
    /^2026-07-15,09:00,CAR-0715-2026,carrot,Bed b1,30,13,Green crate,1,1\.8,11\.2$/,
  );
});

test('dispatches leave as one CSV row each', () => {
  const rows = dispatchesCSV(sample(), 'lb').trim().split('\r\n');
  assert.equal(rows[0], 'lot,harvest_date,crop,sent_date,outlet,kind,weight_lb');
  assert.equal(rows[1], 'CAR-0715-2026,2026-07-15,carrot,2026-07-15,market,market,17.64');
});

test('names cannot run as formulas or break the file', () => {
  let f = sample();
  f = {
    ...f,
    crops: f.crops.map((c) => (c.id === 'carrot' ? { ...c, name: '=HYPERLINK("x")' } : c)),
  };
  f = { ...f, beds: f.beds.map((b) => (b.id === 'b1' ? { ...b, name: 'North, "top"\nrow' } : b)) };
  f = { ...f, containers: f.containers.map((c) => ({ ...c, name: '+crate' })) };
  f = { ...f, outlets: f.outlets.map((o) => (o.id === 'market' ? { ...o, name: '@market' } : o)) };
  const picks = picksCSV(f, 'kg');
  assert.ok(picks.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(picks.includes('"North, ""top"" row"'));
  assert.ok(picks.includes("'+crate"));
  assert.ok(dispatchesCSV(f, 'kg').includes("'@market"));
  assert.equal(picks.trim().split('\r\n').length, 3);
});

test('settings survive bad storage', () => {
  assert.deepEqual(parseSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(parseSettings('{oops'), DEFAULT_SETTINGS);
  assert.deepEqual(parseSettings('[]'), DEFAULT_SETTINGS);
  const s = {
    ...DEFAULT_SETTINGS,
    weight: 'lb',
    length: 'ft',
    nudges: { unsent: true, bed: false, week: true, hour: 12 },
    nudgeAsked: true,
  };
  assert.deepEqual(parseSettings(JSON.stringify(s)), s);
  const odd = parseSettings(
    JSON.stringify({
      weight: 'stone',
      nudges: { hour: 'noon', unsent: 1 },
      log: { ignored: -2, history: 'x' },
    }),
  );
  assert.deepEqual(odd, DEFAULT_SETTINGS);
  assert.equal(
    DEFAULT_SETTINGS.nudges.unsent || DEFAULT_SETTINGS.nudges.bed || DEFAULT_SETTINGS.nudges.week,
    false,
    'nothing is on before permission',
  );
});

function memory() {
  const map = new Map();
  let failing = false;
  const kv = {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      if (failing) throw new Error('disk full');
      map.set(k, v);
    },
    remove: (k) => {
      map.delete(k);
    },
    keys: () => [...map.keys()],
  };
  return {
    map,
    kv,
    fail: (v) => {
      failing = v;
    },
  };
}

test('the ledger saves a farm in parts and reads it back whole', () => {
  const { map, kv } = memory();
  const ledger = createLedger(kv);
  assert.deepEqual(ledger.load(), { farm: EMPTY_FARM, blocked: false });
  const f = sample();
  assert.equal(ledger.save(f), true);
  assert.deepEqual(createLedger(kv).load(), { farm: inOrder(f), blocked: false });
  assert.ok(
    [...map.keys()].some((k) => k.includes('2026-06')) &&
      [...map.keys()].some((k) => k.includes('2026-07')),
  );
});

test('saving one more crate rewrites only its own month', () => {
  const { kv } = memory();
  const writes = [];
  const spy = {
    ...kv,
    set: (k, v) => {
      writes.push(k);
      kv.set(k, v);
    },
  };
  const ledger = createLedger(spy);
  const f = sample();
  ledger.save(f);
  writes.length = 0;
  ledger.save(pick(f, D, 'kale', 'b2', 4800));
  const parts = writes.filter((k) => k.includes('.part.'));
  assert.equal(parts.length, 1);
  assert.ok(parts[0].includes('2026-07'));
});

test('a month with nothing left is removed from storage', () => {
  const { map, kv } = memory();
  const ledger = createLedger(kv);
  const f = sample();
  ledger.save(f);
  ledger.save({ ...f, picks: f.picks.filter((p) => p.day !== '2026-06-30') });
  assert.equal(
    [...map.keys()].some((k) => k.includes('2026-06')),
    false,
  );
  assert.equal(createLedger(kv).load().farm.picks.length, 1);
});

test('a refused write changes nothing and says so', () => {
  const { kv, fail } = memory();
  const ledger = createLedger(kv);
  const f = sample();
  ledger.save(f);
  fail(true);
  assert.equal(ledger.save(pick(f, D, 'kale', 'b2', 4800)), false);
  fail(false);
  assert.deepEqual(createLedger(kv).load().farm, inOrder(f));
});

test('unreadable storage blocks writing until it is set aside, and is kept', () => {
  const { map, kv } = memory();
  const ledger = createLedger(kv);
  ledger.save(sample());
  const key = [...map.keys()].find((k) => k.includes('2026-07'));
  map.set(key, '{broken');
  const again = createLedger(kv);
  assert.deepEqual(again.load(), { farm: EMPTY_FARM, blocked: true });
  assert.equal(again.save(sample()), false, 'nothing is written over data that could not be read');
  assert.equal(again.setAside(), true);
  assert.deepEqual(again.load(), { farm: EMPTY_FARM, blocked: false });
  assert.ok([...map.values()].includes('{broken'), 'the unreadable part is still on the device');
  assert.equal(again.hasAside(), true);
  assert.equal(again.erase(), true);
  assert.equal(map.size, 0);
});
