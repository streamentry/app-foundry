import { mulDivRoundHalfUp } from './money.ts';
import type { Line } from './types.ts';
import { makeLine } from './validate.ts';

/** A visit timer is just a quote id and the moment it started, so it survives an app restart. */
export interface TimerState {
  readonly quoteId: string;
  readonly startedAt: string;
}

export const MAX_VISIT_MINUTES = 24 * 60;

export function serializeTimer(t: TimerState): string {
  return JSON.stringify({ quoteId: t.quoteId, startedAt: t.startedAt });
}

/** Strict read of the stored timer. Anything unreadable is treated as no timer. */
export function parseTimer(text: string | null): TimerState | null {
  if (!text) return null;
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v !== 'object' || v === null) return null;
    const r = v as Record<string, unknown>;
    if (typeof r.quoteId !== 'string' || typeof r.startedAt !== 'string' || Number.isNaN(Date.parse(r.startedAt))) return null;
    return { quoteId: r.quoteId, startedAt: r.startedAt };
  } catch {
    return null;
  }
}

export function elapsedSeconds(startedAt: string, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - Date.parse(startedAt)) / 1000));
}

/** Whole minutes suggested for confirmation: rounded to the nearest minute, at least 1, at most one day. */
export function suggestedMinutes(startedAt: string, nowMs: number): number {
  const minutes = Math.round(elapsedSeconds(startedAt, nowMs) / 60);
  return Math.min(MAX_VISIT_MINUTES, Math.max(1, minutes));
}

/** "1:05:09" or "5:09". */
export function formatClock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0');
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

export function parseMinutes(text: string): number {
  const raw = text.trim();
  if (!/^\d{1,4}$/.test(raw)) throw new RangeError('Enter whole minutes, like 45');
  const minutes = Number(raw);
  if (minutes < 1 || minutes > MAX_VISIT_MINUTES) throw new RangeError('Minutes must be from 1 to 1,440');
  return minutes;
}

/** Hours in hundredths: round-half-up(minutes x 100 / 60). 47 minutes is 78 hundredths (0.78 hr). */
export function minutesToHundredths(minutes: number): number {
  return mulDivRoundHalfUp(minutes, 100, 60);
}

/** "47 min = 0.78 hr": the conversion shown before the labor line is added. */
export function minutesFormula(minutes: number): string {
  const h = minutesToHundredths(minutes);
  return `${minutes} min = ${Math.floor(h / 100)}.${String(h % 100).padStart(2, '0')} hr`;
}

export function laborLineFromMinutes(input: { readonly id: string; readonly minutes: number; readonly ratePerHourMinor: number; readonly description: string }): Line {
  return makeLine({
    id: input.id, kind: 'labor', description: input.description, qtyHundredths: minutesToHundredths(input.minutes), unit: 'hr',
    unitPriceMinor: input.ratePerHourMinor,
  });
}
