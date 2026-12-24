import type { Day } from './days.ts';
import { stopsOf } from './ledger.ts';
import type { Book, Stop } from './types.ts';

export type StatementRow = {
  readonly typeId: string;
  readonly name: string;
  readonly opening: number;
  readonly out: number;
  readonly back: number;
  readonly lost: number;
  readonly closing: number;
};

export type StatementStop = {
  readonly stopId: string;
  readonly day: Day;
  readonly lines: readonly {
    readonly name: string;
    readonly out: number;
    readonly back: number;
    readonly lost: number;
  }[];
};

export type Statement = {
  readonly customerId: string;
  readonly from: Day;
  readonly to: Day;
  readonly rows: readonly StatementRow[];
  readonly stops: readonly StatementStop[];
};

/** One customer's crate account for a period: what they held at the start, what moved, what they hold at the end. */
export function statement(book: Book, customerId: string, from: Day, to: Day): Statement {
  const typeName = (id: string): string => book.types.find((t) => t.id === id)?.name ?? id;
  const counted = stopsOf(book, customerId)
    .filter((s) => s.voidedAt === null && s.day <= to)
    .reverse();
  const rows = [...book.types]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((t): StatementRow => {
      let opening = 0;
      let out = 0;
      let back = 0;
      let lost = 0;
      for (const s of counted) {
        for (const l of s.lines) {
          if (l.typeId !== t.id) continue;
          if (s.day < from) opening += l.out - l.back - l.lost;
          else {
            out += l.out;
            back += l.back;
            lost += l.lost;
          }
        }
      }
      return {
        typeId: t.id,
        name: t.name,
        opening,
        out,
        back,
        lost,
        closing: opening + out - back - lost,
      };
    })
    .filter((r) => r.opening !== 0 || r.out !== 0 || r.back !== 0 || r.lost !== 0);
  const stops = counted
    .filter((s) => s.day >= from)
    .map((s) => ({
      stopId: s.stopId,
      day: s.day,
      lines: s.lines.map((l) => ({
        name: typeName(l.typeId),
        out: l.out,
        back: l.back,
        lost: l.lost,
      })),
    }));
  return { customerId, from, to, rows, stops };
}

function moves(line: {
  readonly out: number;
  readonly back: number;
  readonly lost: number;
}): string {
  const parts = [
    line.out > 0 ? `out ${line.out}` : '',
    line.back > 0 ? `back ${line.back}` : '',
    line.lost > 0 ? `lost ${line.lost}` : '',
  ];
  return parts.filter((p) => p !== '').join(', ');
}

/** The statement as plain text for the share sheet: counts only, no invoice. Notes are the owner's own and stay out. */
export function statementText(
  s: Statement,
  names: { readonly business: string; readonly customer: string },
): string {
  const head = [
    names.business.trim(),
    `Crate statement for ${names.customer}`,
    `${s.from} to ${s.to}`,
  ].filter((l) => l !== '');
  const rows =
    s.rows.length === 0
      ? ['No crates held and none moved in this period.']
      : s.rows.map(
          (r) =>
            `${r.name}: held at start ${r.opening}, out ${r.out}, back ${r.back}, lost ${r.lost}, held at end ${r.closing}`,
        );
  const stops = s.stops.map(
    (x) => `${x.day}  ${x.lines.map((l) => `${l.name} ${moves(l)}`).join('; ')}`,
  );
  return [...head, '', ...rows, ...(stops.length > 0 ? ['', 'Stops', ...stops] : []), ''].join(
    '\n',
  );
}

/** What the customer held once this stop was done, for the crate types on it. Later stops and voided ones do not count. */
export function heldAfter(book: Book, stop: Stop): Record<string, number> {
  const oldestFirst = [...stopsOf(book, stop.customerId)].reverse();
  const upTo = oldestFirst.slice(0, oldestFirst.findIndex((s) => s.stopId === stop.stopId) + 1);
  const lines = upTo.filter((s) => s.voidedAt === null).flatMap((s) => s.lines);
  return Object.fromEntries(
    stop.lines.map((own) => [
      own.typeId,
      lines.filter((l) => l.typeId === own.typeId).reduce((a, l) => a + l.out - l.back - l.lost, 0),
    ]),
  );
}

/** One stop as plain text, to send to the customer straight from the door. No note. */
export function stopText(
  book: Book,
  stop: Stop,
  names: { readonly business: string; readonly customer: string },
): string {
  const held = heldAfter(book, stop);
  const head = [names.business.trim(), `Crate slip for ${names.customer}`, stop.day].filter(
    (l) => l !== '',
  );
  const lines = stop.lines.map((l) => {
    const name = book.types.find((t) => t.id === l.typeId)?.name ?? l.typeId;
    return `${name}: ${moves(l)}, holds ${held[l.typeId] ?? 0} after this stop`;
  });
  return [...head, '', ...lines, ''].join('\n');
}
