/**
 * ScaleRota domain: animals and their dated care log (feeds, sheds, weights, enclosure care, notes).
 * Pure functions only. ScaleRota records what the keeper enters and describes it — it never gives
 * veterinary or husbandry advice, never suggests feeding schedules and never interprets refusals,
 * sheds or weight changes as signs of illness. Feeding intervals come only from the owner.
 */

export type DateKey = string;

export const SEXES = ['unknown', 'female', 'male'] as const;
export type Sex = (typeof SEXES)[number];
export const SEX_LABELS: Readonly<Record<Sex, string>> = {
  unknown: 'Unknown',
  female: 'Female',
  male: 'Male',
};

export const EVENT_KINDS = ['feed', 'shed', 'weight', 'care', 'note'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export const EVENT_LABELS: Readonly<Record<EventKind, string>> = {
  feed: 'Feeding',
  shed: 'Shed',
  weight: 'Weight',
  care: 'Enclosure care',
  note: 'Note',
};

export const FEED_OUTCOMES = ['eaten', 'refused', 'regurgitated'] as const;
export type FeedOutcome = (typeof FEED_OUTCOMES)[number];
export const OUTCOME_LABELS: Readonly<Record<FeedOutcome, string>> = {
  eaten: 'Eaten',
  refused: 'Refused',
  regurgitated: 'Regurgitated',
};

export const SHED_KINDS = ['complete', 'partial', 'stuck'] as const;
export type ShedKind = (typeof SHED_KINDS)[number];
export const SHED_LABELS: Readonly<Record<ShedKind, string>> = {
  complete: 'Complete',
  partial: 'Partial',
  stuck: 'Stuck shed noted',
};

export const CARE_KINDS = [
  'spot-clean',
  'full-clean',
  'substrate',
  'water',
  'lighting',
  'other',
] as const;
export type CareKind = (typeof CARE_KINDS)[number];
export const CARE_LABELS: Readonly<Record<CareKind, string>> = {
  'spot-clean': 'Spot clean',
  'full-clean': 'Full clean',
  substrate: 'Substrate change',
  water: 'Water change',
  lighting: 'Bulb / UVB change',
  other: 'Other',
};

export interface Animal {
  readonly id: string;
  readonly name: string;
  /** Free text, e.g. "Ball python". */
  readonly species: string;
  readonly morph: string;
  readonly sex: Sex;
  /** Hatch or acquired date, if the keeper knows it. */
  readonly sinceDate: DateKey | null;
  /** Enclosure label, e.g. "Rack A · Tub 3". */
  readonly enclosure: string;
  /** Owner-chosen days between feeding entries, or null. ScaleRota never suggests one. */
  readonly feedIntervalDays: number | null;
  readonly notes: string;
}

interface EventBase {
  readonly id: string;
  readonly animalId: string;
  readonly date: DateKey;
  /** Unix ms when the entry was created; orders entries that share a date. */
  readonly loggedAt: number;
  readonly note: string;
}

export interface FeedEvent extends EventBase {
  readonly kind: 'feed';
  readonly item: string;
  readonly count: number;
  readonly outcome: FeedOutcome;
}
export interface ShedEvent extends EventBase {
  readonly kind: 'shed';
  readonly shed: ShedKind;
}
export interface WeightEvent extends EventBase {
  readonly kind: 'weight';
  readonly grams: number;
  readonly lengthMm: number | null;
}
export interface CareEvent extends EventBase {
  readonly kind: 'care';
  readonly care: CareKind;
}
export interface NoteEvent extends EventBase {
  readonly kind: 'note';
}

export type CareLogEvent = FeedEvent | ShedEvent | WeightEvent | CareEvent | NoteEvent;

export const MAX_NAME = 60;
export const MAX_TEXT = 500;
export const MAX_INTERVAL_DAYS = 365;
export const MAX_COUNT = 99;
export const MAX_GRAMS = 200_000;
export const MAX_LENGTH_MM = 10_000;

// ── Dates ────────────────────────────────────────────────────────────────────

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertDateKey(value: string): DateKey {
  const m = DATE_RE.exec(value);
  if (!m) throw new RangeError('Dates must look like 2026-12-04');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (
    y < 1900 ||
    y > 2200 ||
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== mo - 1 ||
    probe.getUTCDate() !== d
  ) {
    throw new RangeError('That date does not exist');
  }
  return value;
}

export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: DateKey): Date {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

function utcDay(key: DateKey): number {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). DST-safe. */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

export function addDays(key: DateKey, days: number): DateKey {
  const t = new Date(utcDay(key) + days * 86_400_000);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

// ── Validation ───────────────────────────────────────────────────────────────

function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

function oneOf<T extends string>(options: readonly T[], value: string, label: string): T {
  if (!(options as readonly string[]).includes(value)) throw new RangeError(`Unknown ${label}`);
  return value as T;
}

function intIn(value: number, min: number, max: number, message: string): number {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(message);
  return value;
}

export function makeAnimal(input: Animal): Animal {
  if (!input.id) throw new RangeError('Missing id');
  const interval = input.feedIntervalDays;
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Name', true),
    species: cleanText(input.species, MAX_NAME, 'Species'),
    morph: cleanText(input.morph, MAX_NAME, 'Morph'),
    sex: oneOf(SEXES, input.sex, 'sex'),
    sinceDate: input.sinceDate ? assertDateKey(input.sinceDate) : null,
    enclosure: cleanText(input.enclosure, MAX_NAME, 'Enclosure label'),
    feedIntervalDays:
      interval === null
        ? null
        : intIn(
            interval,
            1,
            MAX_INTERVAL_DAYS,
            `Feeding interval must be 1–${MAX_INTERVAL_DAYS} days`,
          ),
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
  };
}

export function makeEvent(input: CareLogEvent): CareLogEvent {
  if (!input.id || !input.animalId) throw new RangeError('Missing id');
  const base = {
    id: input.id,
    animalId: input.animalId,
    date: assertDateKey(input.date),
    loggedAt: intIn(input.loggedAt, 0, 8_640_000_000_000, 'Entry time is not valid'),
    note: cleanText(input.note, MAX_TEXT, 'Note', input.kind === 'note'),
  };
  switch (input.kind) {
    case 'feed':
      return {
        ...base,
        kind: 'feed',
        item: cleanText(input.item, MAX_NAME, 'Food item'),
        count: intIn(input.count, 1, MAX_COUNT, `Count must be 1–${MAX_COUNT}`),
        outcome: oneOf(FEED_OUTCOMES, input.outcome, 'feeding outcome'),
      };
    case 'shed':
      return { ...base, kind: 'shed', shed: oneOf(SHED_KINDS, input.shed, 'shed type') };
    case 'weight':
      return {
        ...base,
        kind: 'weight',
        grams: intIn(input.grams, 1, MAX_GRAMS, 'Weight must be a whole number of grams'),
        lengthMm:
          input.lengthMm === null
            ? null
            : intIn(input.lengthMm, 1, MAX_LENGTH_MM, 'Length is out of range'),
      };
    case 'care':
      return { ...base, kind: 'care', care: oneOf(CARE_KINDS, input.care, 'care type') };
    case 'note':
      return { ...base, kind: 'note' };
    default:
      throw new RangeError('Unknown entry type');
  }
}

// ── Number parsing ───────────────────────────────────────────────────────────

/** Strict whole grams: "85", "1250" or "1,250". No decimals, units or signs. */
export function parseGrams(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d{1,3}(,\d{3})+$|^\d+$/.test(raw))
    throw new RangeError('Enter weight in whole grams, like 85 or 1,250');
  const grams = Number(raw.replace(/,/g, ''));
  if (!Number.isSafeInteger(grams) || grams < 1)
    throw new RangeError('Weight must be at least 1 g');
  if (grams > MAX_GRAMS) throw new RangeError('That weight is too large');
  return grams;
}

/** Length in centimetres with at most one decimal, stored as integer millimetres. "92.5" → 925. */
export function parseLengthMm(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d+(\.\d)?$/.test(raw))
    throw new RangeError('Enter length in cm with up to one decimal, like 92.5');
  const [whole, frac = '0'] = raw.split('.') as [string, string?];
  const mm = Number(whole) * 10 + Number(frac);
  if (!Number.isSafeInteger(mm) || mm < 1) throw new RangeError('Length must be more than 0 cm');
  if (mm > MAX_LENGTH_MM) throw new RangeError('That length is too large');
  return mm;
}

export function parseCount(text: string): number {
  const raw = text.trim();
  if (!/^\d+$/.test(raw))
    throw new RangeError(`Count must be a whole number from 1 to ${MAX_COUNT}`);
  return intIn(Number(raw), 1, MAX_COUNT, `Count must be a whole number from 1 to ${MAX_COUNT}`);
}

export function formatGrams(grams: number): string {
  return `${String(grams).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} g`;
}

export function formatLengthCm(mm: number | null): string {
  if (mm === null) return '';
  return mm % 10 === 0 ? `${mm / 10}` : `${Math.floor(mm / 10)}.${mm % 10}`;
}

// ── Ordering and stats ───────────────────────────────────────────────────────

/** Newest first: by date, then by when it was logged, then id. */
export function sortEvents<T extends CareLogEvent>(events: readonly T[]): T[] {
  return [...events].sort(
    (a, b) => b.date.localeCompare(a.date) || b.loggedAt - a.loggedAt || b.id.localeCompare(a.id),
  );
}

const feedsOf = (events: readonly CareLogEvent[]): FeedEvent[] =>
  sortEvents(events.filter((e): e is FeedEvent => e.kind === 'feed'));

/** Consecutive refusals counting back from the most recent feeding entry. Descriptive only. */
export function refusalStreak(events: readonly CareLogEvent[]): number {
  let n = 0;
  for (const f of feedsOf(events)) {
    if (f.outcome !== 'refused') break;
    n++;
  }
  return n;
}

/** Days between consecutive sheds, newest gap first, up to `max` gaps. */
export function shedIntervals(events: readonly CareLogEvent[], max = 3): number[] {
  const dates = [...new Set(events.filter((e) => e.kind === 'shed').map((e) => e.date))]
    .sort()
    .reverse();
  const gaps: number[] = [];
  for (let i = 0; i + 1 < dates.length && gaps.length < max; i++) {
    gaps.push(daysBetween(dates[i + 1] as DateKey, dates[i] as DateKey));
  }
  return gaps;
}

export interface WeightTrend {
  readonly latest: WeightEvent;
  readonly previous: WeightEvent | null;
  readonly deltaGrams: number | null;
  /** Percent change from the previous weight, one decimal; null when there is no usable previous weight. */
  readonly percent: number | null;
}

export function percentChange(previous: number, latest: number): number | null {
  if (!Number.isFinite(previous) || !Number.isFinite(latest) || previous === 0) return null;
  return Math.round(((latest - previous) * 1000) / previous) / 10;
}

export function weightTrend(events: readonly CareLogEvent[]): WeightTrend | null {
  const weights = sortEvents(events.filter((e): e is WeightEvent => e.kind === 'weight'));
  const [latest, previous] = weights;
  if (!latest) return null;
  if (!previous) return { latest, previous: null, deltaGrams: null, percent: null };
  return {
    latest,
    previous,
    deltaGrams: latest.grams - previous.grams,
    percent: percentChange(previous.grams, latest.grams),
  };
}

export function describeTrend(t: WeightTrend | null): string {
  if (!t) return 'No weight logged';
  if (!t.previous || t.deltaGrams === null)
    return `${formatGrams(t.latest.grams)} on ${t.latest.date}`;
  if (t.deltaGrams === 0) return `${formatGrams(t.latest.grams)} · same as previous`;
  const sign = t.deltaGrams > 0 ? '+' : '−';
  const pct = t.percent === null ? '' : ` (${sign}${Math.abs(t.percent).toFixed(1)}%)`;
  return `${formatGrams(t.latest.grams)} · ${sign}${formatGrams(Math.abs(t.deltaGrams))}${pct} since ${t.previous.date}`;
}

export type FeedStatus = 'overdue' | 'today' | 'upcoming' | 'unlogged' | 'no-interval';

export interface AnimalSummary {
  readonly animal: Animal;
  readonly lastFeed: FeedEvent | null;
  readonly lastMeal: FeedEvent | null;
  readonly daysSinceMeal: number | null;
  readonly nextFeed: DateKey | null;
  readonly daysUntilFeed: number | null;
  readonly feedStatus: FeedStatus;
  readonly refusals: number;
  readonly lastShed: ShedEvent | null;
  readonly shedGaps: readonly number[];
  readonly trend: WeightTrend | null;
  readonly entryCount: number;
}

/**
 * Next feeding entry = last feeding entry of any outcome + the owner's interval.
 * The owner's interval is the only source; with no interval there is no due date.
 */
export function nextFeedDue(animal: Animal, events: readonly CareLogEvent[]): DateKey | null {
  if (animal.feedIntervalDays === null) return null;
  const last = feedsOf(events)[0];
  return last ? addDays(last.date, animal.feedIntervalDays) : null;
}

export function feedStatus(animal: Animal, due: DateKey | null, today: DateKey): FeedStatus {
  if (animal.feedIntervalDays === null) return 'no-interval';
  if (!due) return 'unlogged';
  const d = daysBetween(today, due);
  return d < 0 ? 'overdue' : d === 0 ? 'today' : 'upcoming';
}

export function summarizeAnimal(
  animal: Animal,
  allEvents: readonly CareLogEvent[],
  today: DateKey,
): AnimalSummary {
  const own = allEvents.filter((e) => e.animalId === animal.id);
  const feeds = feedsOf(own);
  const lastMeal = feeds.find((f) => f.outcome === 'eaten') ?? null;
  const nextFeed = nextFeedDue(animal, own);
  return {
    animal,
    lastFeed: feeds[0] ?? null,
    lastMeal,
    daysSinceMeal: lastMeal ? daysBetween(lastMeal.date, today) : null,
    nextFeed,
    daysUntilFeed: nextFeed ? daysBetween(today, nextFeed) : null,
    feedStatus: feedStatus(animal, nextFeed, today),
    refusals: refusalStreak(own),
    lastShed: sortEvents(own.filter((e): e is ShedEvent => e.kind === 'shed'))[0] ?? null,
    shedGaps: shedIntervals(own),
    trend: weightTrend(own),
    entryCount: own.length,
  };
}

/** Keeps the owner's roster order (creation order) so tiles never jump under the thumb. */
export function summarize(
  animals: readonly Animal[],
  events: readonly CareLogEvent[],
  today: DateKey,
): AnimalSummary[] {
  return animals.map((a) => summarizeAnimal(a, events, today));
}

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

export function describeSinceMeal(s: Pick<AnimalSummary, 'daysSinceMeal'>): string {
  const d = s.daysSinceMeal;
  if (d === null) return 'No meal logged';
  if (d < 0) return 'Last meal dated in the future';
  if (d === 0) return 'Ate today';
  return `${plural(d, 'day')} since last meal`;
}

export function describeNextFeed(s: Pick<AnimalSummary, 'feedStatus' | 'daysUntilFeed'>): string {
  const d = s.daysUntilFeed ?? 0;
  switch (s.feedStatus) {
    case 'overdue':
      return `Feeding day was ${plural(Math.abs(d), 'day')} ago`;
    case 'today':
      return 'Feeding day today';
    case 'upcoming':
      return d === 1 ? 'Next feeding tomorrow' : `Next feeding in ${d} days`;
    case 'unlogged':
      return 'Log a feeding to start your interval';
    case 'no-interval':
      return 'No feeding interval set';
  }
}

export function describeEvent(e: CareLogEvent): string {
  switch (e.kind) {
    case 'feed': {
      const what = e.item ? `${e.count} × ${e.item}` : e.count > 1 ? `${e.count} items` : '';
      return [OUTCOME_LABELS[e.outcome], what].filter(Boolean).join(' · ');
    }
    case 'shed':
      return `Shed · ${SHED_LABELS[e.shed].toLowerCase()}`;
    case 'weight':
      return e.lengthMm === null
        ? formatGrams(e.grams)
        : `${formatGrams(e.grams)} · ${formatLengthCm(e.lengthMm)} cm`;
    case 'care':
      return CARE_LABELS[e.care];
    case 'note':
      return 'Note';
  }
}

// ── CSV ──────────────────────────────────────────────────────────────────────

/** CSV cell with spreadsheet formula-injection protection. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

function eventDetail(e: CareLogEvent): string {
  switch (e.kind) {
    case 'feed':
      return [
        OUTCOME_LABELS[e.outcome],
        e.item ? `${e.count} x ${e.item}` : `count ${e.count}`,
      ].join(' - ');
    case 'shed':
      return SHED_LABELS[e.shed];
    case 'weight':
      return '';
    case 'care':
      return CARE_LABELS[e.care];
    case 'note':
      return '';
  }
}

export function toCSV(animals: readonly Animal[], events: readonly CareLogEvent[]): string {
  const byId = new Map(animals.map((a) => [a.id, a]));
  const rows = [
    [
      'Animal',
      'Species',
      'Enclosure',
      'Date',
      'Entry',
      'Detail',
      'Weight (g)',
      'Length (cm)',
      'Note',
    ],
  ];
  for (const e of sortEvents(events)) {
    const a = byId.get(e.animalId);
    if (!a) continue;
    rows.push([
      a.name,
      a.species,
      a.enclosure,
      e.date,
      EVENT_LABELS[e.kind],
      eventDetail(e),
      e.kind === 'weight' ? String(e.grams) : '',
      e.kind === 'weight' ? formatLengthCm(e.lengthMm) : '',
      e.note,
    ]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ── Backup ───────────────────────────────────────────────────────────────────

export const BACKUP_FORMAT = 'scalerota-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_ANIMALS = 1_000;
export const MAX_BACKUP_EVENTS = 100_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly animals: readonly Animal[];
  readonly events: readonly CareLogEvent[];
}

export function makeBackup(
  animals: readonly Animal[],
  events: readonly CareLogEvent[],
  now: Date,
): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    animals,
    events,
  };
}

type Rec = Record<string, unknown>;

function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new RangeError(`${label} is not valid`);
  return value as Rec;
}

function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function nullableNum(r: Rec, key: string): number | null {
  const v = r[key];
  return v === null || v === undefined ? null : num(r, key);
}

function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  return v === null || v === undefined ? null : str(r, key);
}

function parseAnimal(v: unknown): Animal {
  const r = asRecord(v, 'Animal');
  return makeAnimal({
    id: str(r, 'id'),
    name: str(r, 'name'),
    species: str(r, 'species'),
    morph: str(r, 'morph'),
    sex: str(r, 'sex') as Sex,
    sinceDate: nullableStr(r, 'sinceDate'),
    enclosure: str(r, 'enclosure'),
    feedIntervalDays: nullableNum(r, 'feedIntervalDays'),
    notes: str(r, 'notes'),
  });
}

function parseEvent(v: unknown): CareLogEvent {
  const r = asRecord(v, 'Log entry');
  const base = {
    id: str(r, 'id'),
    animalId: str(r, 'animalId'),
    date: str(r, 'date'),
    loggedAt: num(r, 'loggedAt'),
    note: str(r, 'note'),
  };
  const kind = str(r, 'kind');
  switch (kind) {
    case 'feed':
      return makeEvent({
        ...base,
        kind: 'feed',
        item: str(r, 'item'),
        count: num(r, 'count'),
        outcome: str(r, 'outcome') as FeedOutcome,
      });
    case 'shed':
      return makeEvent({ ...base, kind: 'shed', shed: str(r, 'shed') as ShedKind });
    case 'weight':
      return makeEvent({
        ...base,
        kind: 'weight',
        grams: num(r, 'grams'),
        lengthMm: nullableNum(r, 'lengthMm'),
      });
    case 'care':
      return makeEvent({ ...base, kind: 'care', care: str(r, 'care') as CareKind });
    case 'note':
      return makeEvent({ ...base, kind: 'note' });
    default:
      throw new RangeError('Backup has an unknown entry type');
  }
}

/** Validates the entire backup — every record, id, link and bound — before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new RangeError('This file is not a ScaleRota backup');
  }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT) throw new RangeError('This file is not a ScaleRota backup');
  if (root.version !== BACKUP_VERSION) {
    throw new RangeError(
      typeof root.version === 'number' && root.version > BACKUP_VERSION
        ? 'This backup was made by a newer version of ScaleRota'
        : 'This backup version is not supported',
    );
  }
  if (!Array.isArray(root.animals) || !Array.isArray(root.events))
    throw new RangeError('Backup is incomplete');
  if (root.animals.length > MAX_BACKUP_ANIMALS || root.events.length > MAX_BACKUP_EVENTS)
    throw new RangeError('Backup is too large');
  const animals = root.animals.map(parseAnimal);
  const animalIds = new Set(animals.map((a) => a.id));
  if (animalIds.size !== animals.length) throw new RangeError('Backup has duplicate animals');
  const events = root.events.map(parseEvent);
  if (new Set(events.map((e) => e.id)).size !== events.length)
    throw new RangeError('Backup has duplicate log entries');
  if (events.some((e) => !animalIds.has(e.animalId)))
    throw new RangeError('Backup has log entries for a missing animal');
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, animals, events };
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6)
    .toString(36)
    .padStart(6, '0')}`;
}

/** The one-tap roster actions. Weigh needs a number so it opens the form instead. */
export type QuickAction = 'fed' | 'refused' | 'shed';

/** Builds a quick-log entry for today, reusing the last food item and count so "Fed" is one tap. */
export function quickEvent(
  action: QuickAction,
  animalId: string,
  lastFeed: FeedEvent | null,
  today: DateKey,
  id: string,
  now: number,
): CareLogEvent {
  const base = { id, animalId, date: today, loggedAt: now, note: '' };
  if (action === 'shed') return makeEvent({ ...base, kind: 'shed', shed: 'complete' });
  return makeEvent({
    ...base,
    kind: 'feed',
    item: lastFeed?.item ?? '',
    count: lastFeed?.count ?? 1,
    outcome: action === 'fed' ? 'eaten' : 'refused',
  });
}
