import { addDays, daysBetween, isDayKey } from './dates.ts';

export const SPOTS = ['living', 'bedroom', 'kitchen', 'bath', 'office', 'outdoor'] as const;
export type Spot = (typeof SPOTS)[number];

export const MIN_INTERVAL = 1;
export const MAX_INTERVAL = 90;
export const MAX_NAME = 40;
export const MAX_PLANTS = 200;
export const MIN_RHYTHM_WATERINGS = 3;
const MAX_HISTORY = 60;

export interface Plant {
  id: string;
  name: string;
  spot: Spot;
  intervalDays: number;
  /** Day of the latest watering, YYYY-MM-DD. */
  lastWatered: string;
  /** Watering days, oldest first, at most 60. */
  history: string[];
  /** Day the user pushed the next watering to (YYYY-MM-DD), set by snooze. Cleared by watering or editing. */
  snoozedUntil?: string;
}

export type Status = 'late' | 'today' | 'soon' | 'ok';

export interface PlantInput { name: string; spot: Spot; intervalDays: number; lastWatered: string }

/** Validates a form and returns the cleaned values; throws a RangeError whose message is shown to the user. */
export function cleanInput(input: PlantInput, today: string): PlantInput {
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (!name) throw new RangeError('Give the plant a name.');
  if (name.length > MAX_NAME) throw new RangeError(`Keep the name under ${MAX_NAME + 1} characters.`);
  if (!SPOTS.includes(input.spot)) throw new RangeError('Pick where the plant lives.');
  if (!Number.isInteger(input.intervalDays) || input.intervalDays < MIN_INTERVAL || input.intervalDays > MAX_INTERVAL) {
    throw new RangeError(`Water every ${MIN_INTERVAL}–${MAX_INTERVAL} days.`);
  }
  if (!isDayKey(input.lastWatered)) throw new RangeError('Pick a valid last-watered day.');
  if (daysBetween(input.lastWatered, today) < 0) throw new RangeError('Last watered cannot be in the future.');
  return { name, spot: input.spot, intervalDays: input.intervalDays, lastWatered: input.lastWatered };
}

export function makePlant(id: string, input: PlantInput, today: string): Plant {
  const c = cleanInput(input, today);
  return { id, ...c, history: [c.lastWatered] };
}

function withoutSnooze(plant: Plant): Plant {
  return { id: plant.id, name: plant.name, spot: plant.spot, intervalDays: plant.intervalDays, lastWatered: plant.lastWatered, history: plant.history };
}

/** Applies edited values, keeping the watering history (a new last-watered day is recorded in it). A changed schedule drops any snooze. */
export function editPlant(plant: Plant, input: PlantInput, today: string): Plant {
  const c = cleanInput(input, today);
  const history = c.lastWatered === plant.lastWatered || plant.history.includes(c.lastWatered)
    ? plant.history
    : [...plant.history, c.lastWatered].sort().slice(-MAX_HISTORY);
  const changed = c.lastWatered !== plant.lastWatered || c.intervalDays !== plant.intervalDays;
  return { ...(changed ? withoutSnooze(plant) : plant), ...c, history };
}

export function nextDue(plant: Plant): string {
  const due = addDays(plant.lastWatered, plant.intervalDays);
  return plant.snoozedUntil && isDayKey(plant.snoozedUntil) && plant.snoozedUntil > due ? plant.snoozedUntil : due;
}

/** Days until the next watering: 0 = today, negative = late. */
export function daysUntil(plant: Plant, today: string): number {
  return daysBetween(today, nextDue(plant));
}

export function statusOf(plant: Plant, today: string): Status {
  const d = daysUntil(plant, today);
  return d < 0 ? 'late' : d === 0 ? 'today' : d <= 1 ? 'soon' : 'ok';
}

export function needsWater(plant: Plant, today: string): boolean {
  return daysUntil(plant, today) <= 0;
}

/** How thirsty the plant is: 0 right after watering, 1 on the due day, above 1 when late (capped at 1.5). */
export function thirst(plant: Plant, today: string): number {
  const elapsed = daysBetween(plant.lastWatered, today);
  return Math.min(1.5, Math.max(0, elapsed / plant.intervalDays));
}

/** Records a watering on `day` (idempotent). Watering a past day never moves lastWatered backwards. */
export function waterPlant(plant: Plant, day: string): Plant {
  if (!isDayKey(day)) throw new RangeError('Invalid watering day');
  if (plant.history.includes(day)) return plant;
  const history = [...plant.history, day].sort().slice(-MAX_HISTORY);
  const moved = day > plant.lastWatered;
  const lastWatered = moved ? day : plant.lastWatered;
  return { ...(moved ? withoutSnooze(plant) : plant), history, lastWatered };
}

/** Takes back the latest watering. The plant must keep at least one watering on record. */
export function undoWater(plant: Plant): Plant {
  if (plant.history.length < 2) return plant;
  const history = plant.history.slice(0, -1);
  return { ...plant, history, lastWatered: history[history.length - 1]! };
}

/** Pushes the next watering to tomorrow without recording a watering. */
export function snoozePlant(plant: Plant, today: string): Plant {
  if (!isDayKey(today)) throw new RangeError('Invalid day');
  return { ...plant, snoozedUntil: addDays(today, 1) };
}

/** Median whole-day gap between recorded waterings, clamped to 1–90; null with fewer than 3 waterings. Describes the user's habit, not care advice. */
export function rhythm(history: readonly string[]): number | null {
  const days = [...new Set(history.filter((h) => isDayKey(h)))].sort();
  if (days.length < MIN_RHYTHM_WATERINGS) return null;
  const gaps = days.slice(1).map((d, i) => daysBetween(days[i]!, d)).sort((a, b) => a - b);
  const mid = gaps.length >> 1;
  const median = gaps.length % 2 === 1 ? gaps[mid]! : (gaps[mid - 1]! + gaps[mid]!) / 2;
  return Math.min(MAX_INTERVAL, Math.max(MIN_INTERVAL, Math.round(median)));
}

export function bySchedule(plants: readonly Plant[], today: string): Plant[] {
  return [...plants].sort((a, b) => daysUntil(a, today) - daysUntil(b, today) || a.name.localeCompare(b.name));
}

/** "2 days late", "Due today", "Tomorrow", "In 5 days". */
export function dueLabel(plant: Plant, today: string): string {
  const d = daysUntil(plant, today);
  if (d < 0) return d === -1 ? '1 day late' : `${-d} days late`;
  if (d === 0) return 'Due today';
  return d === 1 ? 'Tomorrow' : `In ${d} days`;
}

export interface Reminder { plantId: string; title: string; body: string; on: string }

/**
 * One reminder per plant on its due day. A plant already due gets a single nudge tomorrow, not a daily
 * nag: that nudge is the last until the plant is watered. `limit` keeps under the iOS 64-pending cap.
 */
export function planReminders(plants: readonly Plant[], today: string, limit = 48): Reminder[] {
  const out: Reminder[] = [];
  for (const p of bySchedule(plants, today)) {
    if (out.length >= limit) break;
    const due = nextDue(p);
    const on = due > today ? due : addDays(today, 1);
    out.push({ plantId: p.id, on, title: `${p.name} needs water`, body: due > today ? `Due today · every ${p.intervalDays} days` : 'Still waiting for a drink' });
  }
  return out;
}

const SPOT_SET: ReadonlySet<string> = new Set(SPOTS);

/** Validates saved data; anything malformed is dropped rather than trusted. */
export function parsePlants(raw: unknown): Plant[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Plant[] = [];
  for (const r of raw as unknown[]) {
    if (typeof r !== 'object' || r === null) continue;
    const x = r as Record<string, unknown>;
    if (typeof x.id !== 'string' || !x.id || seen.has(x.id)) continue;
    if (typeof x.name !== 'string' || !x.name.trim() || x.name.length > MAX_NAME) continue;
    if (typeof x.spot !== 'string' || !SPOT_SET.has(x.spot)) continue;
    if (typeof x.intervalDays !== 'number' || !Number.isInteger(x.intervalDays) || x.intervalDays < MIN_INTERVAL || x.intervalDays > MAX_INTERVAL) continue;
    if (typeof x.lastWatered !== 'string' || !isDayKey(x.lastWatered)) continue;
    const history = Array.isArray(x.history) ? (x.history as unknown[]).filter((h): h is string => typeof h === 'string' && isDayKey(h)) : [];
    const days = [...new Set([...history, x.lastWatered])].sort().slice(-MAX_HISTORY);
    const lastWatered = days[days.length - 1]!;
    const snooze = typeof x.snoozedUntil === 'string' && isDayKey(x.snoozedUntil) && x.snoozedUntil > lastWatered ? { snoozedUntil: x.snoozedUntil } : {};
    seen.add(x.id);
    out.push({ id: x.id, name: x.name, spot: x.spot as Spot, intervalDays: x.intervalDays, lastWatered, history: days, ...snooze });
    if (out.length >= MAX_PLANTS) break;
  }
  return out;
}
