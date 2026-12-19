/**
 * Live guidance for meter entry forms: what a typed reading means against the rig's existing
 * readings, and a shortcut to the latest known value. Pure functions only.
 */
import {
  checkMeterOrder, formatWhole, meterUnit, parseWhole,
  type DateKey, type DistanceUnit, type Meter, type MeterObservation,
} from './rig.ts';

export interface MeterHint {
  readonly tone: 'ok' | 'warn';
  readonly text: string;
}

export interface MeterHintInput {
  readonly text: string;
  readonly date: DateKey | null;
  readonly observations: readonly MeterObservation[];
  readonly meter: Meter;
  readonly unit: DistanceUnit;
  readonly excludeId?: string;
}

/** Same rule as Save (`parseWhole`): "45200" or "45,200". Anything Save would reject gets no hint. */
function parseTyped(text: string): number | null {
  try {
    return parseWhole(text, 'Reading', Number.MAX_SAFE_INTEGER);
  } catch {
    return null;
  }
}

/** Latest observation by date, then highest value on the same day. Skips `excludeId`; with `maxDate`, only dates on or before it. */
function latestObservation(
  observations: readonly MeterObservation[],
  excludeId: string | undefined,
  maxDate: DateKey | null,
): MeterObservation | null {
  let best: MeterObservation | null = null;
  for (const o of observations) {
    if (o.id === excludeId) continue;
    if (maxDate !== null && o.date > maxDate) continue;
    if (!best || o.date > best.date || (o.date === best.date && o.value > best.value)) best = o;
  }
  return best;
}

export function meterHint(input: MeterHintInput): MeterHint | null {
  const value = parseTyped(input.text);
  if (value === null || input.date === null) return null;
  const date = input.date;
  const u = meterUnit(input.meter, input.unit);
  const check = checkMeterOrder({ date, value }, input.observations, input.excludeId);
  if (!check.ok) {
    const c = check.conflict;
    const text = check.direction === 'below-earlier'
      ? `Lower than ${formatWhole(c.value)} ${u} on ${c.date} · Save will ask`
      : `Higher than ${formatWhole(c.value)} ${u} on ${c.date} · Save will ask`;
    return { tone: 'warn', text };
  }
  const prev = latestObservation(input.observations, input.excludeId, date);
  if (!prev) return { tone: 'ok', text: 'First reading for this meter' };
  if (value === prev.value) return { tone: 'ok', text: `Same as ${prev.date}` };
  return { tone: 'ok', text: `Up ${formatWhole(value - prev.value)} ${u} since ${prev.date}` };
}

/**
 * The latest known value, offered as a one-tap fill. Only when the entry is dated on or after
 * that value's date; an entry dated earlier would need the warning flow instead.
 */
export function suggestedReading(
  observations: readonly MeterObservation[],
  date: DateKey | null,
  excludeId?: string,
): number | null {
  if (date === null) return null;
  const latest = latestObservation(observations, excludeId, null);
  if (!latest || date < latest.date) return null;
  return latest.value;
}
