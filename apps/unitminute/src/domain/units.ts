/**
 * Medicare 8-minute rule arithmetic, as published in the CMS Medicare Claims Processing Manual,
 * Pub. 100-04, Ch. 5, section 20.2. Arithmetic only: the user's payer may differ.
 *
 * T = total minutes of timed services.  Total units = floor((T + 7) / 15).
 * Each timed code first gets floor(minutes / 15) units. Leftover units go one each to the codes with
 * the largest remainder (minutes mod 15). When remainders tie across the cut, the user chooses.
 * Untimed (service-based) codes count one unit each, listed separately.
 */

export const RULE_SOURCE = 'Medicare 8-minute rule arithmetic — CMS Medicare Claims Processing Manual, Pub. 100-04, Ch. 5, §20.2. Your payer may differ.';

export interface UnitInput {
  readonly code: string;
  readonly timed: boolean;
  readonly minutes: number;
}

export interface TimedLine {
  readonly code: string;
  readonly minutes: number;
  readonly wholeUnits: number;
  readonly remainder: number;
  /** 1 when this code received a leftover unit, whether by rank or by the user's choice. */
  readonly extraUnit: 0 | 1;
  readonly units: number;
  readonly inTie: boolean;
}

export interface TieGroup {
  /** The codes whose remainders are equal at the cut. */
  readonly codes: readonly string[];
  /** How many of them receive a leftover unit. */
  readonly slots: number;
}

export interface UnitsResult {
  readonly timedMinutes: number;
  /** Units from timed minutes: floor((T + 7) / 15). */
  readonly timedUnits: number;
  readonly lines: readonly TimedLine[];
  readonly untimed: readonly string[];
  readonly untimedUnits: number;
  readonly totalUnits: number;
  readonly leftover: number;
  readonly tie: TieGroup | null;
  /** False while a tie still needs the user's choice. */
  readonly resolved: boolean;
  /** Each step of the working as one line of arithmetic. */
  readonly steps: readonly string[];
}

/** floor((T + 7) / 15): below 8 minutes is 0 units, 8 to 22 is 1, 23 to 37 is 2. */
export function unitsForMinutes(totalMinutes: number): number {
  if (!Number.isSafeInteger(totalMinutes) || totalMinutes < 0) throw new RangeError('Minutes must be a whole number');
  return Math.floor((totalMinutes + 7) / 15);
}

/**
 * Whole minutes of timed service still needed before the next unit is reached: 15 * units + 8 - T.
 * Arithmetic only. It says how many minutes the rule's next threshold is away, not a target to reach.
 * Invalid input throws the same RangeError as unitsForMinutes.
 */
export function minutesToNextUnit(totalMinutes: number): number {
  return 15 * unitsForMinutes(totalMinutes) + 8 - totalMinutes;
}

/** Groups minutes by code (a code used in several segments is one code) in order of first use. */
function groupTimed(inputs: readonly UnitInput[]): { code: string; minutes: number }[] {
  const out: { code: string; minutes: number }[] = [];
  for (const i of inputs) {
    if (!i.timed) continue;
    if (!Number.isSafeInteger(i.minutes) || i.minutes < 0) throw new RangeError('Minutes must be a whole number');
    const found = out.find((o) => o.code === i.code);
    if (found) found.minutes += i.minutes;
    else out.push({ code: i.code, minutes: i.minutes });
  }
  return out.filter((o) => o.minutes > 0);
}

interface Ranked { readonly code: string; readonly remainder: number }

/** Decides who gets the leftover units. Returns the codes that receive one, and the tie group if the cut splits equal remainders. */
function allocateLeftover(ranked: readonly Ranked[], leftover: number, picks: readonly string[]): { winners: Set<string>; tie: TieGroup | null; resolved: boolean } {
  const winners = new Set<string>();
  if (leftover <= 0 || ranked.length === 0) return { winners, tie: null, resolved: true };
  const cut = ranked[Math.min(leftover, ranked.length) - 1]?.remainder ?? 0;
  const above = ranked.filter((r) => r.remainder > cut);
  const group = ranked.filter((r) => r.remainder === cut);
  const slots = leftover - above.length;
  for (const r of above) winners.add(r.code);
  if (slots >= group.length) {
    for (const r of group) winners.add(r.code);
    return { winners, tie: null, resolved: true };
  }
  const tie: TieGroup = { codes: group.map((g) => g.code), slots };
  const valid = picks.length === slots && new Set(picks).size === slots && picks.every((p) => tie.codes.includes(p));
  if (valid) for (const p of picks) winners.add(p);
  return { winners, tie, resolved: valid };
}

function stepLines(timed: readonly { code: string; minutes: number }[], r: { total: number; units: number; lines: readonly TimedLine[]; leftover: number; untimed: readonly string[]; tie: TieGroup | null; resolved: boolean }): string[] {
  const steps: string[] = [];
  if (timed.length === 0) steps.push('Timed minutes: 0');
  else steps.push(`Timed minutes: ${timed.map((t) => String(t.minutes)).join(' + ')} = ${r.total} min`);
  steps.push(`Units: floor((${r.total} + 7) / 15) = ${r.units}`);
  if (r.lines.length > 0) {
    const whole = r.lines.reduce((n, l) => n + l.wholeUnits, 0);
    steps.push(`Whole 15s: ${r.lines.map((l) => `${l.code} floor(${l.minutes}/15) = ${l.wholeUnits}`).join('; ')} (${whole})`);
    steps.push(`Left over: ${r.units} − ${whole} = ${r.leftover}`);
    for (const l of [...r.lines].sort((a, b) => b.remainder - a.remainder)) {
      if (l.remainder > 0) steps.push(`${l.code} remainder ${l.minutes} mod 15 = ${l.remainder}${l.extraUnit ? ' → +1' : ''}${l.inTie && !r.resolved ? ' → tie' : ''}`);
    }
    if (r.tie && !r.resolved) steps.push(`Tie — you choose ${r.tie.slots} of ${r.tie.codes.join(', ')}`);
  }
  if (r.untimed.length > 0) steps.push(`Untimed: ${r.untimed.join(', ')} = ${r.untimed.length}`);
  return steps;
}

/** Full working for one session. `tiePicks` are the codes the user chose when remainders tie; invalid picks leave the tie unresolved. */
export function computeUnits(inputs: readonly UnitInput[], tiePicks: readonly string[] = []): UnitsResult {
  const timed = groupTimed(inputs);
  const total = timed.reduce((n, t) => n + t.minutes, 0);
  const units = unitsForMinutes(total);
  const wholeSum = timed.reduce((n, t) => n + Math.floor(t.minutes / 15), 0);
  const leftover = units - wholeSum;
  const ranked: Ranked[] = timed
    .map((t) => ({ code: t.code, remainder: t.minutes % 15 }))
    .filter((r) => r.remainder > 0)
    .sort((a, b) => b.remainder - a.remainder || a.code.localeCompare(b.code));
  const { winners, tie, resolved } = allocateLeftover(ranked, leftover, tiePicks);
  const lines: TimedLine[] = timed.map((t) => {
    const wholeUnits = Math.floor(t.minutes / 15);
    const extraUnit = winners.has(t.code) ? 1 : 0;
    return { code: t.code, minutes: t.minutes, wholeUnits, remainder: t.minutes % 15, extraUnit, units: wholeUnits + extraUnit, inTie: tie?.codes.includes(t.code) ?? false };
  });
  const untimed: string[] = [];
  for (const i of inputs) if (!i.timed && !untimed.includes(i.code)) untimed.push(i.code);
  const result = { total, units, lines, leftover, untimed, tie, resolved };
  return {
    timedMinutes: total, timedUnits: units, lines, untimed, untimedUnits: untimed.length, totalUnits: units + untimed.length,
    leftover, tie, resolved, steps: stepLines(timed, result),
  };
}
