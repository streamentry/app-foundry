import { assertCurrency } from './currencies.ts';
import { assertDateKey, inclusiveDays, toEpochDay, type DateKey } from './dates.ts';
import { MAX_MINOR, MAX_RATE_MICROS } from './money.ts';
import { assertPlaceCode } from './places.ts';
import {
  TRAVEL_MODES, WINDOW_TYPES, type Account, type BalanceEntry, type Rate, type Rule, type RuleWindow, type Settings, type Trip,
} from './types.ts';

export const MAX_TRIP_DAYS = 3660;
export const MAX_LIMIT_DAYS = 3660;
export const MAX_NEAR_DAYS = 90;

const ISO_DATE = /\b\d{4}-\d{2}-\d{2}\b/g;

/** True when the text holds an account-like run of 8+ digits (spaces, dots, dashes inside a run count; ISO dates do not). */
function hasLongNumber(text: string): boolean {
  const runs = text.replace(ISO_DATE, ' ').match(/\d(?:[ .\-/]?\d)*/g) ?? [];
  return runs.some((run) => run.replace(/\D/g, '').length >= 8);
}

function cleanText(value: string, max: number, label: string, required: boolean, noLongNumbers = false): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = value.replace(/\s+/g, ' ').trim();
  if (required && !text) throw new RangeError(`Enter ${label.toLowerCase()}`);
  if (text.length > max) throw new RangeError(`${label} can be at most ${max} characters`);
  if (noLongNumbers && hasLongNumber(text)) {
    throw new RangeError(`${label} looks like it holds an account or document number. Leave those out.`);
  }
  return text;
}

export function cleanId(id: string): string {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new RangeError('A record id is not valid');
  return id;
}

/**
 * Validates a trip. A real trip may be open (no exit) if it began on or before `today`; a planned trip needs an exit.
 * Pass today = null when reading a backup, where "now" is not known.
 */
export function makeTrip(input: Trip, today: DateKey | null): Trip {
  const entry = assertDateKey(input.entry);
  const exit = input.exit === null ? null : assertDateKey(input.exit);
  if (input.planned && exit === null) throw new RangeError('A planned trip needs an exit date');
  if (exit !== null && toEpochDay(exit) < toEpochDay(entry)) throw new RangeError('The exit date cannot be before the entry date');
  if (exit !== null && inclusiveDays(entry, exit) > MAX_TRIP_DAYS) throw new RangeError('A trip can be at most 3,660 days');
  if (exit === null && today !== null) {
    if (toEpochDay(entry) > toEpochDay(today)) throw new RangeError('A trip you are still on must have started by today. Set an exit date or plan it.');
    if (inclusiveDays(entry, today) > MAX_TRIP_DAYS) throw new RangeError('A trip can be at most 3,660 days');
  }
  return {
    id: cleanId(input.id), place: assertPlaceCode(input.place), entry, exit,
    note: cleanText(input.note, 200, 'Note', false, true), planned: input.planned === true,
  };
}

function wholeDays(value: number, max: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 1 || value > max) throw new RangeError(`${label} must be a whole number from 1 to ${max.toLocaleString('en-US')}`);
  return value;
}

export function makeWindow(input: RuleWindow): RuleWindow {
  if (input.type === 'ROLLING') return { type: 'ROLLING', days: wholeDays(input.days, MAX_LIMIT_DAYS, 'The window length') };
  if (input.type === 'CALENDAR_YEAR') return { type: 'CALENDAR_YEAR' };
  if (input.type === 'FIXED') {
    const start = assertDateKey(input.start);
    const end = assertDateKey(input.end);
    if (toEpochDay(end) < toEpochDay(start)) throw new RangeError('The window cannot end before it starts');
    if (inclusiveDays(start, end) > MAX_LIMIT_DAYS) throw new RangeError('A fixed window can be at most 3,660 days');
    return { type: 'FIXED', start, end };
  }
  throw new RangeError('Choose a window type');
}

export function makeRule(input: Rule): Rule {
  if (!WINDOW_TYPES.includes(input.window.type)) throw new RangeError('Choose a window type');
  if (!TRAVEL_MODES.includes(input.travelMode)) throw new RangeError('Choose which travel days count');
  const places = [...new Set(input.places.map(assertPlaceCode))];
  if (places.length === 0) throw new RangeError('Choose at least one place');
  if (places.length !== input.places.length) throw new RangeError('A place is listed twice');
  return {
    id: cleanId(input.id), name: cleanText(input.name, 40, 'A rule name', true, true), places: [...places].sort(),
    limitDays: wholeDays(input.limitDays, MAX_LIMIT_DAYS, 'The limit'), window: makeWindow(input.window), travelMode: input.travelMode,
  };
}

export function makeAccount(input: Account): Account {
  return { id: cleanId(input.id), label: cleanText(input.label, 40, 'An account nickname', true, true), currency: assertCurrency(input.currency) };
}

export function makeEntry(input: BalanceEntry): BalanceEntry {
  if (!Number.isSafeInteger(input.balanceMinor) || input.balanceMinor < 0 || input.balanceMinor > MAX_MINOR) {
    throw new RangeError('A balance must be zero or more');
  }
  return { id: cleanId(input.id), accountId: cleanId(input.accountId), date: assertDateKey(input.date), balanceMinor: input.balanceMinor };
}

export function makeRate(input: Rate): Rate {
  if (!Number.isSafeInteger(input.year) || input.year < 1900 || input.year > 2200) throw new RangeError('Enter a year like 2026');
  if (!Number.isSafeInteger(input.rateMicros) || input.rateMicros < 1 || input.rateMicros > MAX_RATE_MICROS) throw new RangeError('A rate must be more than zero');
  return { year: input.year, currency: assertCurrency(input.currency), rateMicros: input.rateMicros };
}

export function makeSettings(input: Settings): Settings {
  if (!Number.isSafeInteger(input.nearDays) || input.nearDays < 1 || input.nearDays > MAX_NEAR_DAYS) {
    throw new RangeError(`"Near limit" must be a whole number from 1 to ${MAX_NEAR_DAYS}`);
  }
  const t = input.thresholdMinor;
  if (t !== null && (!Number.isSafeInteger(t) || t < 0 || t > MAX_MINOR)) throw new RangeError('A threshold must be zero or more');
  return { nearDays: input.nearDays, homeCurrency: assertCurrency(input.homeCurrency), thresholdMinor: t, setupDone: input.setupDone === true };
}

/** A whole number from typed text, strictly: digits only. */
export function parseWholeNumber(text: string, label: string): number {
  const raw = text.trim();
  if (!/^\d{1,5}$/.test(raw)) throw new RangeError(`${label} must be a whole number`);
  return Number(raw);
}
