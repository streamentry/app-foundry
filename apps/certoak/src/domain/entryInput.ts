/**
 * CertOak entry-form helpers: quick credit steps and recent-activity suggestions.
 * Pure functions only. The only import is type-only (erased at runtime), so tests can run without resolving certs.ts.
 * Credits are handled as integer quarter-credits (1 credit = 4 quarters), matching certs.ts.
 */
import type { Category } from './certs';

/** Quick-pick credit amounts in quarter-credits: 0.5, 1, 2, 4 and 8 credits. */
export const CREDIT_PRESETS: readonly number[] = [2, 4, 8, 16, 32];

const MIN_QUARTERS = 1;
/** 9,999.75 credits, same ceiling as MAX_QUARTERS in certs.ts. */
const MAX_QUARTERS = 39_999;
const CREDITS_RE = /^(\d{1,4})(?:\.(\d{1,2}))?$/;

/** Parses credit text into quarter-credits, or null when it is blank, malformed or not a 0.25 step. */
function quartersFromText(text: string): number | null {
  const m = CREDITS_RE.exec(text.trim());
  if (!m) return null;
  const whole = Number(m[1] ?? '0');
  const hundredths = Number(((m[2] ?? '') + '00').slice(0, 2));
  if (hundredths % 25 !== 0) return null;
  return whole * 4 + hundredths / 25;
}

/** Shortest exact credit text, same shape as creditsText in certs.ts: 4 → "1", 6 → "1.5", 1 → "0.25". */
function textFromQuarters(quarters: number): string {
  const whole = Math.floor(quarters / 4);
  const rest = quarters % 4;
  return rest === 0 ? String(whole) : rest === 2 ? `${whole}.5` : `${whole}.${rest * 25}`;
}

/**
 * Moves the credits by whole quarter steps. Unparsable or blank text counts as 0 before the step.
 * The result is clamped to 0.25 … 9999.75 credits.
 */
export function stepCreditsText(text: string, deltaQuarters: number): string {
  const current = quartersFromText(text) ?? 0;
  const next = Math.min(MAX_QUARTERS, Math.max(MIN_QUARTERS, current + deltaQuarters));
  return textFromQuarters(next);
}

export interface ActivitySource {
  readonly id: string;
  readonly certId: string;
  readonly date: string;
  readonly title: string;
  readonly provider: string;
  readonly category: Category;
}

export interface RecentActivity {
  readonly title: string;
  readonly provider: string;
  readonly category: Category;
}

/**
 * Distinct recent activities for one certification, newest first. Two entries are the same when their
 * title and provider match ignoring case and surrounding spaces. Blank titles are skipped.
 * Does not mutate the input.
 */
export function recentActivities(entries: readonly ActivitySource[], certId: string, limit = 4): RecentActivity[] {
  const ordered = entries
    .filter((e) => e.certId === certId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const seen = new Set<string>();
  const out: RecentActivity[] = [];
  for (const e of ordered) {
    if (out.length >= limit) break;
    const title = e.title.trim();
    if (!title) continue;
    const provider = e.provider.trim();
    const key = `${title.toLowerCase()}|${provider.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ title, provider, category: e.category });
  }
  return out;
}
