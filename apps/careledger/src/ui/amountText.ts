import { plainMinor, toEditText, type DecimalSep } from '../domain/index.ts';

/** Edit text for a stored amount: "12.50", with the device's decimal separator. Empty for no value. */
export function amountText(minor: number | null | undefined, sep: DecimalSep): string {
  return minor === null || minor === undefined ? '' : toEditText(plainMinor(minor), sep);
}
