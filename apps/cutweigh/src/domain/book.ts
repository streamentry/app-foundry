import { MOST_LINES, MOST_TESTS, readLine, readTest, type Flaw } from './check.ts';
import type { Day } from './days.ts';
import { lineKey, nameKey } from './names.ts';
import { newestFirst } from './order.ts';
import type { Line, LineKind, Test } from './types.ts';

export { MOST_LINES };

const NO_PRICE: Readonly<Record<LineKind, number | null>> = {
  cut: null,
  byproduct: 0,
  waste: null,
};

export type Fault = Flaw | 'missing' | 'closed' | 'nothing-weighed';
export type Result =
  | { readonly ok: true; readonly tests: readonly Test[]; readonly changed: Test }
  | { readonly ok: false; readonly fault: Fault };
const no = (fault: Fault): Result => ({ ok: false, fault });

/** Puts a test in its place in the book, or on the end. It is checked as strictly as one from a file. */
export function saveTest(tests: readonly Test[], test: Test): Result {
  const read = readTest(test);
  if (!read.ok) return no(read.why);
  const known = tests.some((t) => t.id === test.id);
  if (!known && tests.length >= MOST_TESTS) return no('too-many');
  const next = known ? tests.map((t) => (t.id === test.id ? test : t)) : [...tests, test];
  return { ok: true, tests: next, changed: test };
}

function alter(
  tests: readonly Test[],
  id: string,
  today: Day,
  work: (test: Test) => Test | Fault,
): Result {
  const test = tests.find((t) => t.id === id);
  if (!test) return no('missing');
  const after = work(test);
  return typeof after === 'string' ? no(after) : saveTest(tests, { ...after, touchedOn: today });
}

/** Weights move only while the ticket is open. */
const onOpen =
  (work: (test: Test) => Test | Fault) =>
  (test: Test): Test | Fault =>
    test.status === 'closed' ? 'closed' : work(test);

/** What stands on the ticket besides its lines. Unit and currency stay what they were at the start. */
export type Details = Pick<Test, 'item' | 'supplier' | 'date' | 'weight' | 'cost' | 'note'>;

export const editTest = (
  tests: readonly Test[],
  id: string,
  details: Details,
  today: Day,
): Result =>
  alter(tests, id, today, (t) =>
    t.status === 'closed' && details.weight !== t.weight ? 'closed' : { ...t, ...details },
  );

/** The line as it goes on the ticket: a further tub of a cut takes the price the cut already has there. */
function priced(line: Line, others: readonly Line[]): Line {
  const same = others.find((l) => l.id !== line.id && lineKey(l) === lineKey(line));
  return same ? { ...line, price: same.price } : line;
}

export function addLine(tests: readonly Test[], id: string, line: Line, today: Day): Result {
  const read = readLine(line);
  return alter(
    tests,
    id,
    today,
    onOpen((t) => {
      if (!read.ok) return read.why;
      return t.lines.length >= MOST_LINES
        ? 'too-many'
        : { ...t, lines: [...t.lines, priced(line, t.lines)] };
    }),
  );
}

export function saveLine(tests: readonly Test[], id: string, line: Line, today: Day): Result {
  return alter(
    tests,
    id,
    today,
    onOpen((t) =>
      t.lines.some((l) => l.id === line.id)
        ? { ...t, lines: t.lines.map((l) => (l.id === line.id ? priced(line, t.lines) : l)) }
        : 'missing',
    ),
  );
}

export function removeLine(tests: readonly Test[], id: string, lineId: string, today: Day): Result {
  return alter(
    tests,
    id,
    today,
    onOpen((t) => ({ ...t, lines: t.lines.filter((l) => l.id !== lineId) })),
  );
}

/**
 * A shelf price belongs to a cut, not to a tub: every line of the same name and kind gets it. Nothing, or zero, clears it:
 * a cut is then without a price, and a by-product is given away.
 */
export function setPrice(
  tests: readonly Test[],
  id: string,
  lineId: string,
  price: number | null,
  today: Day,
): Result {
  return alter(tests, id, today, (t) => {
    const line = t.lines.find((l) => l.id === lineId);
    if (!line) return 'missing';
    if (line.kind === 'waste') return 'price';
    const next = price || NO_PRICE[line.kind];
    return {
      ...t,
      lines: t.lines.map((l) => (lineKey(l) === lineKey(line) ? { ...l, price: next } : l)),
    };
  });
}

export const close = (tests: readonly Test[], id: string, today: Day): Result =>
  alter(tests, id, today, (t) =>
    t.lines.length === 0
      ? 'nothing-weighed'
      : { ...t, status: 'closed', closedOn: t.closedOn ?? today },
  );

export const reopen = (tests: readonly Test[], id: string, today: Day): Result =>
  alter(tests, id, today, (t) => ({ ...t, status: 'open' }));

/** The owner's own price for this name: from this ticket, else from the newest test of the item it can be used from. */
export function lastPrice(
  tests: readonly Test[],
  test: Test,
  name: string,
  kind: LineKind,
): number | null {
  if (kind === 'waste') return null;
  const earlier = newestFirst(tests).filter(
    (t) =>
      t.id !== test.id &&
      nameKey(t.item) === nameKey(test.item) &&
      t.unit === test.unit &&
      t.money.symbol === test.money.symbol &&
      t.money.decimals === test.money.decimals,
  );
  for (const t of [test, ...earlier]) {
    const line = t.lines.find((l) => l.kind === kind && nameKey(l.name) === nameKey(name));
    if (line && line.price !== null) return line.price;
  }
  return NO_PRICE[kind];
}
