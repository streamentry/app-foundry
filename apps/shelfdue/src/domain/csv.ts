import { plainMoney } from './money.ts';
import { standings } from './shop.ts';
import type { Shop } from './types.ts';

/** A cell that a spreadsheet will show as typed: quoted when needed, and never run as a formula. */
export function cell(value: string | number | null): string {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
/** Starts with a byte-order mark so that Excel reads accented names as UTF-8. */
const sheet = (rows: readonly (readonly (string | number | null)[])[]): string =>
  `\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;

const money = (minor: number | null, decimals: 0 | 2): string | null =>
  minor === null ? null : plainMoney(minor, decimals).replace(/,/g, '');

/** One row per batch, open or closed. */
export function batchesCSV(shop: Shop, decimals: 0 | 2): string {
  const products = new Map(shop.products.map((p) => [p.id, p]));
  const sections = new Map(shop.sections.map((s) => [s.id, s]));
  const all = standings(shop);
  const rows = shop.batches.map((b) => {
    const p = products.get(b.productId);
    const st = all.get(b.id);
    const end = st?.closed ? st.last : null;
    return [
      p?.name ?? '',
      (p && sections.get(p.sectionId)?.name) ?? '',
      b.date,
      b.addedDay,
      b.qty,
      money(b.priceMinor, decimals),
      st?.closed ? 'closed' : 'open',
      st?.left ?? 0,
      st?.pct ?? 0,
      end?.day ?? null,
      end ? (end.kind === 'pull' ? end.left : 0) : null,
    ];
  });
  return sheet([
    [
      'Product',
      'Section',
      'Date on pack',
      'Logged',
      'Units',
      'Unit price',
      'State',
      'Units left',
      'Percent off',
      'Closed on',
      'Units pulled',
    ],
    ...rows,
  ]);
}

const KIND = {
  markdown: 'Markdown',
  keep: 'Price kept',
  sold: 'Sold out',
  pull: 'Pulled',
} as const;

/** One row per entry made against a batch. */
export function actionsCSV(shop: Shop, decimals: 0 | 2): string {
  const products = new Map(shop.products.map((p) => [p.id, p]));
  const batches = new Map(shop.batches.map((b) => [b.id, b]));
  const rows = shop.actions.map((a) => {
    const b = batches.get(a.batchId);
    const value = a.kind === 'pull' && b && b.priceMinor !== null ? a.left * b.priceMinor : null;
    return [
      a.day,
      (b && products.get(b.productId)?.name) ?? '',
      b?.date ?? '',
      KIND[a.kind],
      a.kind === 'sold' ? 0 : a.left,
      a.kind === 'markdown' ? a.pct : null,
      a.step,
      money(value, decimals),
    ];
  });
  return sheet([
    ['Day', 'Product', 'Date on pack', 'Entry', 'Units', 'Percent off', 'Step', 'Value pulled'],
    ...rows,
  ]);
}
