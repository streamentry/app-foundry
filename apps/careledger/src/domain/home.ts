import {
  isLocked,
  nextDateOf,
  stationOf,
  deadlineInfo,
  type DeadlineInfo,
  type NextDate,
  type Station,
} from './bill.ts';
import { formatMinor, plainMinor } from './money.ts';
import { STATE_LABELS, type Bill, type Recipient } from './types.ts';

export type StationCounts = readonly [number, number, number, number];

/** Bills per station. Void bills are listed with Closed so they stay readable. */
export function stationCounts(bills: readonly Bill[]): StationCounts {
  const counts: [number, number, number, number] = [0, 0, 0, 0];
  for (const b of bills) counts[stationOf(b.state)] += 1;
  return counts;
}

/** The station shown first: the earliest one that still has an unfinished bill, else Closed. */
export function earliestUnfinished(bills: readonly Bill[]): Station {
  for (const station of [0, 1, 2] as const) {
    if (bills.some((b) => stationOf(b.state) === station && !isLocked(b.state))) return station;
  }
  return 3;
}

const FAR = '9999-12-31';

/** Next up: the nearest user-set date first, then the oldest received, then id for a stable order. */
export function compareNextUp(a: Bill, b: Bill): number {
  const da = nextDateOf(a)?.date ?? FAR;
  const db = nextDateOf(b)?.date ?? FAR;
  return (
    da.localeCompare(db) || a.receivedDate.localeCompare(b.receivedDate) || a.id.localeCompare(b.id)
  );
}

export function billsAtStation(bills: readonly Bill[], station: Station): readonly Bill[] {
  return bills.filter((b) => stationOf(b.state) === station).sort(compareNextUp);
}

export interface NearestDate extends NextDate {
  readonly billId: string;
  readonly info: DeadlineInfo;
}

/** The single nearest date across every open bill, for the one-glance line on Home. */
export function nearestDate(bills: readonly Bill[], today: string): NearestDate | null {
  let best: NearestDate | null = null;
  for (const bill of bills) {
    const next = nextDateOf(bill);
    if (next && (!best || next.date < best.date))
      best = { ...next, billId: bill.id, info: deadlineInfo(next.date, today) };
  }
  return best;
}

/**
 * Searches every bill (not just the selected station) by provider, recipient first name, service/received/due/
 * appeal dates, billed or asked or statement amounts, or state word. Empty query returns no results. Sorted by Next up.
 */
export function searchBills(
  bills: readonly Bill[],
  recipients: readonly Recipient[],
  query: string,
): Bill[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [];
  const names = new Map(recipients.map((r) => [r.id, r.name] as const));
  return bills
    .filter((b) => {
      const s = b.statement;
      const fields = [
        b.provider,
        b.recipientId ? (names.get(b.recipientId) ?? '') : '',
        b.serviceDate,
        b.receivedDate,
        b.dueDate ?? '',
        b.appealBy ?? '',
        STATE_LABELS[b.state],
        formatMinor(b.billedMinor),
        plainMinor(b.billedMinor),
        formatMinor(b.askedMinor),
        plainMinor(b.askedMinor),
        s ? formatMinor(s.shareMinor) : '',
        s ? plainMinor(s.shareMinor) : '',
      ];
      return fields.some((field) => field.toLocaleLowerCase().includes(needle));
    })
    .sort(compareNextUp);
}
