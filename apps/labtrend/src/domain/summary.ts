import { formatValue } from './numbers.ts';
import type { ResultView } from './trend.ts';
import { BAND_LABELS, type Test } from './types.ts';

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
export function accessibilitySummary(test: Test, views: readonly ResultView[], fmt: SummaryFormat = DEFAULT_FORMAT): string {
  const latest = views[views.length - 1];
  if (!latest) return 'No results in this span.';
  const value = withUnit(fmt.value(latest.result.mantissa, test.decimals), latest.result.unit);
  if (views.length === 1) return `1 result, ${value}. Add another result to see a trend.`;
  const previous = views[views.length - 2];
  let movement = 'unit changed since the previous result';
  if (latest.change && previous) {
    const since = `${fmt.month(previous.result.date)} ${previous.result.date.slice(0, 4)}`;
    const size = fmt.value(Math.abs(latest.change.delta), test.decimals);
    movement = latest.change.direction === 'same' ? `unchanged since ${since}` : `${latest.change.direction} ${size} since ${since}`;
  }
  const band = latest.band === 'noRange' ? '' : `, ${BAND_LABELS[latest.band].toLowerCase()}`;
  return `${views.length} results, latest ${value}, ${movement}${band}`;
}

/** Label for one point: "5.7 %, 2026-03-02, within the range you entered". */
export function pointLabel(test: Test, view: ResultView, fmt: SummaryFormat = DEFAULT_FORMAT, dateText: string = view.result.date): string {
  const base = `${withUnit(fmt.value(view.result.mantissa, test.decimals), view.result.unit)}, ${dateText}`;
  return view.band === 'noRange' ? base : `${base}, ${BAND_LABELS[view.band].toLowerCase()}`;
}
