import { addDays, isDayKey } from './dates.ts';

export const MAX_EXPENSES = 20000;
export const MAX_NOTE = 80;
/** Largest single amount in minor units: 99,999,999.99 for a 2-decimal currency. */
export const MAX_MINOR = 9_999_999_999;

export interface Currency { code: string; symbol: string; decimals: 0 | 2; name: string }
export const CURRENCIES: readonly Currency[] = [
  { code: 'USD', symbol: '$', decimals: 2, name: 'US dollar' },
  { code: 'EUR', symbol: '€', decimals: 2, name: 'Euro' },
  { code: 'GBP', symbol: '£', decimals: 2, name: 'Pound' },
  { code: 'CAD', symbol: 'CA$', decimals: 2, name: 'Canadian dollar' },
  { code: 'AUD', symbol: 'A$', decimals: 2, name: 'Australian dollar' },
  { code: 'INR', symbol: '₹', decimals: 2, name: 'Rupee' },
  { code: 'JPY', symbol: '¥', decimals: 0, name: 'Yen' },
  { code: 'KRW', symbol: '₩', decimals: 0, name: 'Won' },
  { code: 'VND', symbol: '₫', decimals: 0, name: 'Dong' },
];
export const currencyOf = (code: string): Currency => CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0]!;

export const CATEGORIES = ['food', 'home', 'transport', 'bills', 'health', 'fun', 'shopping', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, string> = {
  food: 'Food', home: 'Home', transport: 'Travel', bills: 'Bills', health: 'Health', fun: 'Fun', shopping: 'Shopping', other: 'Other',
};
export const isCategory = (v: unknown): v is Category => typeof v === 'string' && (CATEGORIES as readonly string[]).includes(v);

export interface Expense { id: string; day: string; minor: number; category: Category; note: string }
export interface Settings { currency: string; /** Monthly budget in minor units; 0 = none. */ budget: number }
export const DEFAULT_SETTINGS: Settings = { currency: 'USD', budget: 0 };

/** Strict amount parser: digits with an optional decimal part no longer than the currency allows. Returns minor units or null. */
export function parseAmount(text: string, cur: Currency): number | null {
  const raw = text.trim().replace(/\s+/g, '');
  // Commas are grouping marks, unless they are the only separator in a decimal currency ("12,50").
  const t = cur.decimals === 0 || raw.includes('.') ? raw.replace(/,/g, '') : raw.replace(/,/g, '.');
  if (!/^\d+(\.\d+)?$/.test(t) && !(cur.decimals > 0 && /^\.\d+$/.test(t))) return null;
  const [whole = '0', frac = ''] = t.split('.');
  if (frac.length > cur.decimals) return null;
  if (cur.decimals === 0 && t.includes('.')) return null;
  const minor = Number(whole || '0') * 10 ** cur.decimals + Number((frac + '00').slice(0, cur.decimals) || '0');
  return Number.isSafeInteger(minor) && minor > 0 && minor <= MAX_MINOR ? minor : null;
}

/** "1,234.50", "1,235". Groups thousands; never uses floating point for the digits. */
export function formatMinor(minor: number, cur: Currency): string {
  const neg = minor < 0;
  const abs = Math.abs(Math.trunc(minor));
  const unit = 10 ** cur.decimals;
  const whole = Math.floor(abs / unit);
  const frac = abs % unit;
  const w = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}${w}${cur.decimals ? '.' + String(frac).padStart(cur.decimals, '0') : ''}`;
}
export const formatMoney = (minor: number, cur: Currency): string => `${cur.symbol}${formatMinor(minor, cur)}`;

/** Text for an amount field: "12.50" (no grouping, no symbol). */
export function amountText(minor: number, cur: Currency): string {
  const unit = 10 ** cur.decimals;
  return cur.decimals ? `${Math.floor(minor / unit)}.${String(minor % unit).padStart(cur.decimals, '0')}` : String(minor);
}

export function makeExpense(id: string, day: string, minor: number, category: Category, note: string): Expense {
  if (!isDayKey(day)) throw new RangeError('Pick a valid date.');
  if (!Number.isSafeInteger(minor) || minor <= 0 || minor > MAX_MINOR) throw new RangeError('Enter an amount above zero.');
  if (!isCategory(category)) throw new RangeError('Pick a category.');
  const n = note.trim().replace(/\s+/g, ' ');
  if (n.length > MAX_NOTE) throw new RangeError(`Keep the note under ${MAX_NOTE + 1} characters.`);
  return { id, day, minor, category, note: n };
}

/** "2026-12" for a day or a month key. */
export const monthOf = (day: string): string => day.slice(0, 7);
export const isMonthKey = (m: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

export function shiftMonth(month: string, delta: number): string {
  const [y = 0, m = 1] = month.split('-').map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`;
}

export function monthLabel(month: string): string {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const [y, m] = month.split('-');
  return `${names[Number(m) - 1] ?? ''} ${y}`;
}

export const inMonth = (list: readonly Expense[], month: string): Expense[] => list.filter((e) => monthOf(e.day) === month);
export const total = (list: readonly Expense[]): number => list.reduce((s, e) => s + e.minor, 0);

export interface Slice { category: Category; minor: number; share: number }
/** Spending per category for a month, largest first; shares are 0..1 of the month total. */
export function breakdown(list: readonly Expense[], month: string): Slice[] {
  const rows = inMonth(list, month);
  const sum = total(rows);
  const by = new Map<Category, number>();
  for (const e of rows) by.set(e.category, (by.get(e.category) ?? 0) + e.minor);
  return [...by.entries()].map(([category, minor]) => ({ category, minor, share: sum ? minor / sum : 0 })).sort((a, b) => b.minor - a.minor || a.category.localeCompare(b.category));
}

export type BudgetState = 'none' | 'ok' | 'near' | 'over';
export interface Budget { state: BudgetState; spent: number; limit: number; left: number; used: number }
export function budgetOf(spent: number, limit: number): Budget {
  if (limit <= 0) return { state: 'none', spent, limit: 0, left: 0, used: 0 };
  const used = spent / limit;
  return { state: spent > limit ? 'over' : used >= 0.85 ? 'near' : 'ok', spent, limit, left: limit - spent, used };
}

export interface DayGroup { day: string; minor: number; items: Expense[] }
/** Expenses of a month grouped by day, newest day first; within a day, newest entry first. */
export function groupByDay(list: readonly Expense[], month: string): DayGroup[] {
  const map = new Map<string, Expense[]>();
  for (const e of inMonth(list, month)) map.set(e.day, [...(map.get(e.day) ?? []), e]);
  return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([day, items]) => ({ day, minor: total(items), items: [...items].reverse() }));
}

/** Days with the most recent spending, for "average per day" (counts elapsed days of the month, at least 1). */
export function dailyAverage(spent: number, month: string, today: string): number {
  const elapsed = monthOf(today) === month ? Number(today.slice(8, 10)) : monthOf(today) > month ? daysInMonth(month) : 1;
  return Math.round(spent / Math.max(1, elapsed));
}
export function daysInMonth(month: string): number {
  const next = shiftMonth(month, 1);
  return Math.round((Date.UTC(Number(next.slice(0, 4)), Number(next.slice(5)) - 1, 1) - Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 1)) / 86_400_000);
}

/** CSV cell: quotes when needed, and neutralises spreadsheet formulas by prefixing a single quote. */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(list: readonly Expense[], cur: Currency): string {
  const rows = [...list].sort((a, b) => a.day.localeCompare(b.day));
  const head = 'date,category,amount,currency,note';
  return [head, ...rows.map((e) => [e.day, CATEGORY_LABEL[e.category], amountText(e.minor, cur), cur.code, csvCell(e.note)].map((v, i) => (i === 4 ? v : csvCell(v))).join(','))].join('\n');
}

export function parseExpenses(raw: unknown): Expense[] {
  if (!Array.isArray(raw)) return [];
  const ids = new Set<string>();
  const out: Expense[] = [];
  for (const r of raw as unknown[]) {
    if (typeof r !== 'object' || r === null) continue;
    const x = r as Record<string, unknown>;
    if (typeof x.id !== 'string' || !x.id || ids.has(x.id) || typeof x.day !== 'string' || typeof x.minor !== 'number' || typeof x.note !== 'string' || !isCategory(x.category)) continue;
    try { out.push(makeExpense(x.id, x.day, x.minor, x.category, x.note)); ids.add(x.id); } catch { /* skip malformed */ }
    if (out.length >= MAX_EXPENSES) break;
  }
  return out;
}

export function parseSettings(raw: unknown): Settings {
  const x = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const currency = typeof x.currency === 'string' && CURRENCIES.some((c) => c.code === x.currency) ? x.currency : DEFAULT_SETTINGS.currency;
  const budget = typeof x.budget === 'number' && Number.isSafeInteger(x.budget) && x.budget >= 0 && x.budget <= MAX_MINOR ? x.budget : 0;
  return { currency, budget };
}

export const today7 = (today: string): string => addDays(today, -6);
