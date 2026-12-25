import { bareMoney, type Coin } from './money.ts';
import { stepOf, vanDay, type Core, type Shop } from './shop.ts';
import { LOST_WORDS, STEP_WORDS } from './words.ts';

/** A cell that starts like a formula, also behind blanks or in full-width signs, is marked as text. */
const FORMULA = /^\s*[=+\-@＝＋－＠]|^[\t\r]/;
/** Some spreadsheets split at a semicolon even inside quotes, so a sign behind one is marked as well. */
const INNER = /(;\s*)(?=[=+\-@＝＋－＠])/g;
const cell = (raw: string): string => {
  const text = raw.replace(INNER, "$1'");
  return `"${(FORMULA.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

type Column = readonly [
  head: string,
  value: (core: Core, supplier: string, coin: Coin) => string | null,
];
const COLUMNS: readonly Column[] = [
  ['Supplier', (_, supplier) => supplier],
  ['Part', (c) => c.part],
  ['Vehicle or job', (c) => c.job],
  ['Receipt', (c) => c.receipt],
  ['Bought', (c) => c.bought],
  ['Return by', (c) => c.returnBy],
  ['Core charge', (c, _, { places }) => bareMoney(c.charge, places)],
  ['Currency', (_, __, { symbol }) => symbol],
  ['Step', (c) => STEP_WORDS[stepOf(c)]],
  ['In the van', vanDay],
  ['Handed over', (c) => c.returned],
  ['Credit reference', (c) => c.reference],
  ['Closed', (c) => c.end?.day ?? null],
  [
    'Credited',
    (c, _, { places }) => (c.end?.kind === 'credited' ? bareMoney(c.end.amount, places) : null),
  ],
  ['Lost because', (c) => (c.end?.kind === 'lost' ? LOST_WORDS[c.end.why] : null)],
  ['Note', (c) => (c.end?.kind === 'lost' ? c.end.note : null)],
];

/** Every core, open and closed, oldest purchase first. */
export function coresCsv(shop: Shop, coin: Coin): string {
  const names = new Map(shop.suppliers.map((s) => [s.id, s.name]));
  const rows = [...shop.cores]
    .sort((a, b) => (a.bought < b.bought ? -1 : a.bought > b.bought ? 1 : a.loggedAt - b.loggedAt))
    .map((core) =>
      COLUMNS.map(([, value]) => cell(value(core, names.get(core.supplierId) ?? '', coin) ?? '')),
    );
  return [COLUMNS.map(([head]) => cell(head)), ...rows].map((row) => row.join(',')).join('\r\n');
}
