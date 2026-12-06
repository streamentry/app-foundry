import { formatBps, formatSigned, formatValue, fromDateKey, type DecimalSep, type SummaryFormat } from '../domain/index.ts';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long' });

/** "5 Dec 2026" in the device language. Storage and CSV keep ISO dates. */
export const dateText = (key: string): string => dateFormat.format(fromDateKey(key));

export const summaryFormat = (sep: DecimalSep): SummaryFormat => ({
  month: (date) => monthFormat.format(fromDateKey(date)),
  value: (mantissa, decimals) => formatValue(mantissa, decimals, sep),
});

export const valueText = (mantissa: number, decimals: number, sep: DecimalSep): string => formatValue(mantissa, decimals, sep);
export const signedText = (mantissa: number, decimals: number, sep: DecimalSep): string => formatSigned(mantissa, decimals, sep);
export const percentText = (bps: number, sep: DecimalSep): string => `${bps > 0 ? '+' : ''}${formatBps(bps, sep)}%`;

export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
