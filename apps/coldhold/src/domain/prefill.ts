import { formatTenths, MAX_TENTHS_C, MIN_TENTHS_C, parseDisplayTenths, toScale, type TempScale } from './temperature.ts';
import type { HoldUnit } from './units.ts';

/**
 * What the keypad starts with: a visible minus for a unit whose upper limit is below zero in the reader's scale, so a
 * freezer reading does not need the sign key every time. One tap on delete or the sign key removes it.
 */
export function startText(unit: Pick<HoldUnit, 'maxTenths'>, scale: TempScale): string {
  return unit.maxTenths !== null && toScale(unit.maxTenths, scale) < 0 ? '-' : '';
}

/** Route params as expo-router hands them over: text, a list, or nothing. */
export type RouteParam = string | readonly string[] | undefined;

/** A link may repeat a parameter; the first value counts. */
export const firstParam = (value: RouteParam): string | undefined => (Array.isArray(value) ? value[0] : (value as string | undefined));

export interface RecordPrefill {
  /** Keypad text in the user's scale, always with "." as the decimal point; empty when nothing valid was given. */
  readonly text: string;
  /** Index into the corrective-action list to preselect, or null. */
  readonly actionIndex: number | null;
}

/**
 * Screenshot builds open the record sheet with a temperature (`c`, in °C) and a corrective action (`action`, a
 * list position 0 to 9) already filled in. Anything that does not validate is ignored, so a bad link opens an
 * empty sheet.
 */
export function prefillRecord(params: { readonly c?: RouteParam; readonly action?: RouteParam }, scale: TempScale): RecordPrefill {
  let text = '';
  const rawC = firstParam(params.c);
  if (rawC !== undefined) {
    try {
      const tenths = parseDisplayTenths(rawC);
      if (tenths !== null && tenths >= MIN_TENTHS_C && tenths <= MAX_TENTHS_C) text = formatTenths(toScale(tenths, scale));
    } catch {
      text = '';
    }
  }
  const rawAction = firstParam(params.action);
  const actionIndex = rawAction !== undefined && /^\d$/.test(rawAction) ? Number(rawAction) : null;
  return { text, actionIndex };
}

