import { addDays } from '../src/domain/days.ts';
import { EMPTY_BOOK, saveCustomer, saveType } from '../src/domain/ledger.ts';

/** Two customers (Corner Cafe, Deli North) and two crate types: milk (4.50 deposit, 200 owned) and bread (no price, fleet unknown). */
export function book2() {
  let b = EMPTY_BOOK;
  b = saveType(b, {
    id: 'milk',
    name: 'Milk crate',
    depositMinor: 450,
    owned: 200,
    retired: false,
    createdAt: 1,
  });
  b = saveType(b, {
    id: 'bread',
    name: 'Bread tray',
    depositMinor: null,
    owned: null,
    retired: false,
    createdAt: 2,
  });
  b = saveCustomer(b, { id: 'cafe', name: 'Corner Cafe', note: '', retired: false, createdAt: 1 });
  b = saveCustomer(b, {
    id: 'deli',
    name: 'Deli North',
    note: 'back door',
    retired: false,
    createdAt: 2,
  });
  return b;
}

let n = 0;
/** lines: [typeId, out, back, lost?] */
export function stop(stopId, customerId, day, lines, note = '') {
  n += 1;
  return {
    stopId,
    customerId,
    day,
    at: Date.parse(`${day}T09:00:00Z`) + n,
    note,
    lines: lines.map(([typeId, out, back, lost = 0], i) => ({
      id: `${stopId}-${i}`,
      typeId,
      out,
      back,
      lost,
    })),
  };
}

export const TODAY = '2026-12-24';

/** 150 customers, 30 stops a day of two crate types, about three years. */
export function longBook(entries, customers = 150) {
  const b = book2();
  return {
    types: b.types,
    customers: Array.from({ length: customers }, (_, i) => ({
      id: `customer-${i}`,
      name: `Customer number ${i}`,
      note: '',
      retired: false,
      createdAt: i,
    })),
    entries: Array.from({ length: entries }, (_, i) => ({
      id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      stopId: `00000000-0000-4000-9000-${String(i >> 1).padStart(12, '0')}`,
      customerId: `customer-${(i >> 1) % customers}`,
      typeId: i % 2 === 0 ? 'milk' : 'bread',
      day: addDays('2024-01-02', Math.floor(i / 60)),
      at: 1_700_000_000_000 + i,
      out: 3,
      back: 2,
      lost: 0,
      note: '',
      voidedAt: null,
    })),
  };
}
