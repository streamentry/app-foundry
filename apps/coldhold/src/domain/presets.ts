import type { MessageKey } from './messages.ts';
import { applySuggestion, DEFAULT_INTERVAL_HOURS, LIMIT_SUGGESTIONS, makeUnit, type HoldUnit, type LimitSuggestion, type UnitKind } from './units.ts';
import type { TempScale } from './temperature.ts';

/** What the first-run setup and the unit form offer. Each points at one common reference limit. */
export const PRESETS = ['fridge', 'freezer', 'hot'] as const;
export type Preset = (typeof PRESETS)[number];

const SUGGESTION: Readonly<Record<Preset, number>> = { fridge: 0, freezer: 1, hot: 2 };
export const PRESET_KEYS: Readonly<Record<Preset, MessageKey>> = { fridge: 'preset.fridge', freezer: 'preset.freezer', hot: 'preset.hot' };
export const PRESET_KIND: Readonly<Record<Preset, UnitKind>> = { fridge: 'cold', freezer: 'cold', hot: 'hot' };

export function presetSuggestion(preset: Preset): LimitSuggestion {
  const suggestion = LIMIT_SUGGESTIONS[SUGGESTION[preset]];
  if (!suggestion) throw new RangeError(`No reference limit for ${preset}`);
  return suggestion;
}

/** Below this a cold unit is drawn as a freezer (tenths of °C). */
const FREEZER_BELOW = -50;

/** Which preset a unit looks like, from its kind and limits; used for its symbol only. */
export function presetOf(unit: Pick<HoldUnit, 'kind' | 'maxTenths'>): Preset {
  if (unit.kind === 'hot') return 'hot';
  return unit.maxTenths !== null && unit.maxTenths <= FREEZER_BELOW ? 'freezer' : 'fridge';
}

/** "Fridge" when it is the first of its name, otherwise the next number: "Fridge 1" and "Fridge 2" give "Fridge 3". */
export function freeName(base: string, taken: readonly string[]): string {
  const stem = base.toLowerCase();
  const numbers = taken.map((name) => name.trim().toLowerCase()).flatMap((name) => {
    if (name === stem) return [1];
    const rest = name.startsWith(`${stem} `) ? name.slice(stem.length + 1) : '';
    return /^\d{1,4}$/.test(rest) ? [Number(rest)] : [];
  });
  return numbers.length === 0 ? base : `${base} ${Math.max(...numbers) + 1}`;
}

export type SetupCounts = Readonly<Record<Preset, number>>;
export const FIRST_COUNTS: SetupCounts = { fridge: 2, freezer: 1, hot: 0 };
export const MAX_PER_PRESET = 12;

/**
 * Units for the counts chosen on the setup screen, named "Fridge 1", "Fridge 2" (or plain "Fridge" for one), with
 * the reference limits that screen shows next to each count. The person sees and confirms them there.
 */
export function setupUnits(counts: SetupCounts, scale: TempScale, nameOf: (preset: Preset) => string, id: () => string): HoldUnit[] {
  return PRESETS.flatMap((preset) => {
    const { min, max } = applySuggestion(presetSuggestion(preset), scale);
    const count = Math.min(MAX_PER_PRESET, Math.max(0, Math.trunc(counts[preset])));
    return Array.from({ length: count }, (_, i) => makeUnit({
      id: id(), name: count === 1 ? nameOf(preset) : `${nameOf(preset)} ${i + 1}`, kind: PRESET_KIND[preset],
      minTenths: min, maxTenths: max, intervalHours: DEFAULT_INTERVAL_HOURS,
    }));
  });
}
