import { en } from '../i18n/locales/en.ts';
import type { Strings } from '../i18n/types.ts';
import { formatValue } from './numbers.ts';
import type { ResultView } from './trend.ts';
import type { Test } from './types.ts';

export interface SummaryFormat {
  readonly month: (date: string) => string;
  readonly value: (mantissa: number, decimals: number) => string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

/** English month names, for tests and as the default. The app passes an Intl formatter. */
export const DEFAULT_FORMAT: SummaryFormat = {
  month: (date) => MONTHS[Number(date.slice(5, 7)) - 1] ?? date,
  value: (mantissa, decimals) => formatValue(mantissa, decimals),
};

const withUnit = (text: string, unit: string): string => (unit ? `${text} ${unit}` : text);

/** One sentence for screen readers: "6 results, latest 5.7 %, down 0.3 since March". The table view repeats every value. */
export function accessibilitySummary(test: Test, views: readonly ResultView[], fmt: SummaryFormat = DEFAULT_FORMAT, s: Strings = en): string {
  const latest = views[views.length - 1];
  if (!latest) return s.noResultsInSpan;
  const value = withUnit(fmt.value(latest.result.mantissa, test.decimals), latest.result.unit);
  if (views.length === 1) return s.oneResultSummary(value);
  const previous = views[views.length - 2];
  let movement = s.movementUnit;
  if (latest.change && previous) {
    const since = `${fmt.month(previous.result.date)} ${previous.result.date.slice(0, 4)}`;
    const size = fmt.value(Math.abs(latest.change.delta), test.decimals);
    movement = latest.change.direction === 'same' ? s.movementUnchanged(since) : s.movementSince(latest.change.direction, size, since);
  }
  const band = latest.band === 'noRange' ? null : s.bandInline[latest.band];
  return s.trendSummary(views.length, value, movement, band);
}

/** Label for one point: "5.7 %, 2026-03-02, within the range you entered". */
export function pointLabel(test: Test, view: ResultView, fmt: SummaryFormat = DEFAULT_FORMAT, dateText: string = view.result.date, s: Strings = en): string {
  const value = withUnit(fmt.value(view.result.mantissa, test.decimals), view.result.unit);
  return s.pointSpoken(value, dateText, view.band === 'noRange' ? null : s.bandInline[view.band]);
}
