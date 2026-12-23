import { englishPlaceName, formatAmount, PLACE_CODES, RULE_STATE_LABELS, TRAVEL_MODE_LABELS, WINDOW_LABELS, type Rule } from '../domain/index.ts';

/** "$1,234.50" in the account's currency. Display follows the device; storage and CSV keep ".". */
export const money = (minor: number, currency: string): string => formatAmount(minor, currency);

export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

let names: Intl.DisplayNames | null | undefined;
const cache = new Map<string, string>();

/**
 * The device's name for a place code. Hermes (iOS) has no Intl.DisplayNames and returns the code,
 * so the bundled English table fills in whenever the device gives back nothing better.
 */
export function placeName(code: string): string {
  const hit = cache.get(code);
  if (hit) return hit;
  if (names === undefined) {
    try { names = new Intl.DisplayNames(undefined, { type: 'region' }); } catch { names = null; }
  }
  let name = code;
  try { name = names?.of(code) ?? code; } catch { name = code; }
  if (name === code) name = englishPlaceName(code);
  cache.set(code, name);
  return name;
}

/** Every place with its name, sorted by name. Computed once. */
let sorted: readonly { code: string; name: string }[] | null = null;
export function allPlaces(): readonly { code: string; name: string }[] {
  if (!sorted) sorted = PLACE_CODES.map((code) => ({ code, name: placeName(code) })).sort((a, b) => a.name.localeCompare(b.name));
  return sorted;
}

/** "Mar 1 - Mar 10, 2026" style text from two date keys, using the device locale. */
export function dateText(key: string): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  try {
    return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(y, m - 1, d, 12));
  } catch {
    return key;
  }
}

export function monthName(month: number, year: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, { month: 'long' }).format(new Date(year, month - 1, 1, 12));
  } catch {
    return String(month);
  }
}

export function monthShort(month: number, year: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, { month: 'short' }).format(new Date(year, month - 1, 1, 12));
  } catch {
    return String(month);
  }
}

/** "Rolling 183 days", "Calendar year", "Fixed dates". The person set this. */
export function windowKind(rule: Rule): string {
  const w = rule.window;
  return w.type === 'ROLLING' ? `${WINDOW_LABELS[w.type]} ${w.days} days` : WINDOW_LABELS[w.type];
}

export const stateLabel = (state: keyof typeof RULE_STATE_LABELS): string => RULE_STATE_LABELS[state];
export const travelLabel = (rule: Rule): string => TRAVEL_MODE_LABELS[rule.travelMode];
