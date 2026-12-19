/**
 * CertOak domain: IT certifications, their renewal cycles and the owner's continuing-education ledger.
 * Pure functions only — no device, storage or network dependencies.
 *
 * Boundaries: every requirement (credits, annual minimum, dates, fee) is entered by the owner.
 * CertOak never says an issuer accepted or approved credits; the strongest status is
 * "submitted to issuer", set by the owner. It is a personal record, not a compliance certificate.
 */

export type DateKey = string;

// ───────────────────────── Types ─────────────────────────

export interface Certification {
  readonly id: string;
  /** Issuer as the owner typed it, e.g. a vendor or professional body. Plain text only. */
  readonly issuer: string;
  readonly name: string;
  readonly credentialId: string;
  readonly earnedOn: DateKey | null;
  /** Owner-entered minimum per cycle year, in integer quarter-credits, or null. */
  readonly annualMinQuarters: number | null;
  /** Owner-entered annual fee due date, or null. */
  readonly feeDue: DateKey | null;
  /** Owner-entered fee amount in integer minor units (cents), or null. */
  readonly feeMinor: number | null;
  readonly notes: string;
}

/** One renewal cycle. Exactly one cycle per certification is open (closedOn === null). */
export interface Cycle {
  readonly id: string;
  readonly certId: string;
  readonly start: DateKey;
  /** Inclusive last day of the cycle (expiry / renewal deadline). */
  readonly end: DateKey;
  /** Owner-entered credits required this cycle, in integer quarter-credits, or null. */
  readonly requiredQuarters: number | null;
  /** Date the owner started the next cycle; archived cycles keep every entry. */
  readonly closedOn: DateKey | null;
}

export const CATEGORIES = ['training', 'webinar', 'conference', 'teaching', 'selfStudy', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Readonly<Record<Category, string>> = {
  training: 'Training',
  webinar: 'Webinar',
  conference: 'Conference',
  teaching: 'Teaching',
  selfStudy: 'Self-study',
  other: 'Other',
};

/** Short ledger codes so the table stays tabular on narrow phones. */
export const CATEGORY_CODES: Readonly<Record<Category, string>> = {
  training: 'TRN',
  webinar: 'WEB',
  conference: 'CONF',
  teaching: 'TCH',
  selfStudy: 'SELF',
  other: 'OTH',
};

/** Owner-set flags only. There is deliberately no "approved" or "accepted" state. */
export const ENTRY_STATUSES = ['logged', 'submitted'] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];

export const ENTRY_STATUS_LABELS: Readonly<Record<EntryStatus, string>> = {
  logged: 'Logged',
  submitted: 'Submitted to issuer',
};

export interface CreditEntry {
  readonly id: string;
  readonly certId: string;
  readonly cycleId: string;
  readonly date: DateKey;
  readonly title: string;
  readonly provider: string;
  readonly category: Category;
  /** Credits × 4, so 1.25 credits is stored exactly as 5. */
  readonly quarters: number;
  /** URL, certificate number or other reference, as text. */
  readonly evidence: string;
  readonly note: string;
  readonly status: EntryStatus;
}

export const MAX_NAME = 80;
export const MAX_SHORT = 80;
export const MAX_EVIDENCE = 300;
export const MAX_TEXT = 500;
/** 9,999.75 credits. */
export const MAX_QUARTERS = 39_999;
export const MAX_FEE_MINOR = 1_000_000_00;

// ───────────────────────── Dates ─────────────────────────

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertDateKey(value: string): DateKey {
  const m = DATE_RE.exec(value);
  if (!m) throw new RangeError('Dates must look like 2026-12-04');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2200 || probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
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

/** Local noon on that day, so DST shifts never move it to another date. */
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

function fromUtcDay(ms: number): DateKey {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). DST-safe. */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

export function addDays(key: DateKey, days: number): DateKey {
  return fromUtcDay(utcDay(key) + days * 86_400_000);
}

/** Calendar-month addition that clamps to the month's last day (Jan 31 + 1 → Feb 28/29). */
export function addMonths(key: DateKey, months: number): DateKey {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  const targetIndex = (m - 1) + months;
  const ty = y + Math.floor(targetIndex / 12);
  const tm = ((targetIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}

// ───────────────────────── Credits & money ─────────────────────────

/**
 * Strict credit parsing into integer quarter-credits. Accepts "2", "1.5", "0.25", "1.50", "12.75".
 * Rejects negatives, exponents, commas, and anything that is not a multiple of 0.25.
 * Returns null for an empty string so optional fields can stay blank.
 */
export function parseCredits(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  const m = /^(\d{1,4})(?:\.(\d{1,2}))?$/.exec(raw);
  if (!m) throw new RangeError('Enter credits like 1, 1.5 or 0.25');
  const whole = Number(m[1]);
  const hundredths = Number(((m[2] ?? '') + '00').slice(0, 2));
  if (hundredths % 25 !== 0) throw new RangeError('Credits must be in steps of 0.25');
  const quarters = whole * 4 + hundredths / 25;
  if (quarters > MAX_QUARTERS) throw new RangeError('That is more credits than CertOak can record');
  return quarters;
}

/** Fixed two decimals for tabular alignment: 5 → "1.25", 4 → "1.00". */
export function formatCredits(quarters: number): string {
  const sign = quarters < 0 ? '-' : '';
  const q = Math.abs(quarters);
  const whole = Math.floor(q / 4).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${whole}.${String((q % 4) * 25).padStart(2, '0')}`;
}

/** Shortest exact form for editing and speech: 4 → "1", 6 → "1.5", 5 → "1.25". */
export function creditsText(quarters: number): string {
  const whole = Math.floor(quarters / 4);
  const rest = quarters % 4;
  return rest === 0 ? String(whole) : rest === 2 ? `${whole}.5` : `${whole}.${rest * 25}`;
}

/** Strict money parsing into integer minor units. Accepts "120", "120.5", "1,250.00". */
export function parseMoney(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new RangeError('Enter an amount like 125 or 1,250.00');
  }
  const [whole, frac = ''] = raw.replace(/,/g, '').split('.') as [string, string?];
  const minor = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isSafeInteger(minor) || minor > MAX_FEE_MINOR) throw new RangeError('That amount is too large');
  return minor;
}

export function formatMoney(minor: number | null): string {
  if (minor === null) return '';
  const whole = Math.floor(minor / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${whole}.${String(minor % 100).padStart(2, '0')}`;
}

// ───────────────────────── Validation ─────────────────────────

function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

function optionalQuarters(value: number | null, label: string): number | null {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 1 || value > MAX_QUARTERS) throw new RangeError(`${label} must be more than zero`);
  return value;
}

export function makeCertification(input: Certification): Certification {
  if (!input.id) throw new RangeError('Missing id');
  const fee = input.feeMinor;
  if (fee !== null && (!Number.isSafeInteger(fee) || fee < 0 || fee > MAX_FEE_MINOR)) throw new RangeError('Fee must be a positive amount');
  return {
    id: input.id,
    issuer: cleanText(input.issuer, MAX_SHORT, 'Issuer', true),
    name: cleanText(input.name, MAX_NAME, 'Certification name', true),
    credentialId: cleanText(input.credentialId, MAX_SHORT, 'Credential ID'),
    earnedOn: input.earnedOn ? assertDateKey(input.earnedOn) : null,
    annualMinQuarters: optionalQuarters(input.annualMinQuarters, 'Annual minimum'),
    feeDue: input.feeDue ? assertDateKey(input.feeDue) : null,
    feeMinor: fee,
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
  };
}

export function makeCycle(input: Cycle): Cycle {
  if (!input.id || !input.certId) throw new RangeError('Missing id');
  const start = assertDateKey(input.start);
  const end = assertDateKey(input.end);
  if (daysBetween(start, end) < 1) throw new RangeError('The cycle must end after it starts');
  if (daysBetween(start, end) > 366 * 10) throw new RangeError('A cycle can be at most 10 years long');
  return {
    id: input.id,
    certId: input.certId,
    start,
    end,
    requiredQuarters: optionalQuarters(input.requiredQuarters, 'Credits required'),
    closedOn: input.closedOn ? assertDateKey(input.closedOn) : null,
  };
}

export function makeEntry(input: CreditEntry): CreditEntry {
  if (!input.id || !input.certId || !input.cycleId) throw new RangeError('Missing id');
  if (!CATEGORIES.includes(input.category)) throw new RangeError('Unknown category');
  if (!ENTRY_STATUSES.includes(input.status)) throw new RangeError('Unknown status');
  if (!Number.isInteger(input.quarters) || input.quarters < 1 || input.quarters > MAX_QUARTERS) {
    throw new RangeError('Credits must be at least 0.25');
  }
  return {
    id: input.id,
    certId: input.certId,
    cycleId: input.cycleId,
    date: assertDateKey(input.date),
    title: cleanText(input.title, MAX_NAME, 'Activity', true),
    provider: cleanText(input.provider, MAX_SHORT, 'Provider'),
    category: input.category,
    quarters: input.quarters,
    evidence: cleanText(input.evidence, MAX_EVIDENCE, 'Evidence'),
    note: cleanText(input.note, MAX_TEXT, 'Note'),
    status: input.status,
  };
}

// ───────────────────────── Cycle maths ─────────────────────────

export type CycleStatus = 'complete' | 'onPace' | 'behind' | 'endedShort' | 'noTarget';

/** Allowed shortfall against straight-line pace, as a fraction of the requirement, before "behind". */
export const PACE_TOLERANCE = 0.1;
export const DAYS_PER_MONTH = 30.4375;

export function sortEntries(entries: readonly CreditEntry[]): CreditEntry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function inCycle(cycle: Pick<Cycle, 'start' | 'end'>, date: DateKey): boolean {
  return daysBetween(cycle.start, date) >= 0 && daysBetween(date, cycle.end) >= 0;
}

export interface CycleProgress {
  readonly cycle: Cycle;
  /** Quarter-credits from this cycle's entries dated inside the cycle. */
  readonly loggedQuarters: number;
  readonly submittedQuarters: number;
  readonly remainingQuarters: number | null;
  readonly entryCount: number;
  /** Entries attached to the cycle but dated outside it; shown, never counted. */
  readonly outsideCount: number;
  readonly totalDays: number;
  readonly elapsedDays: number;
  /** Days from today to the last day of the cycle; negative once it has passed. */
  readonly daysLeft: number;
  readonly timeFraction: number;
  readonly creditFraction: number | null;
  /** Quarter-credits per month needed to finish on time, rounded up to a quarter; null when not applicable. */
  readonly paceQuartersPerMonth: number | null;
  readonly status: CycleStatus;
}

/**
 * Required pace in quarter-credits per month. With less than a month left everything remaining is due
 * "this month". Returns null when nothing remains or the cycle has ended (pace is meaningless then).
 */
export function requiredPace(remainingQuarters: number, daysLeft: number): number | null {
  if (remainingQuarters <= 0 || daysLeft < 0) return null;
  const months = Math.max(1, (daysLeft + 1) / DAYS_PER_MONTH);
  return Math.ceil(remainingQuarters / months);
}

export function cycleProgress(cycle: Cycle, entries: readonly CreditEntry[], today: DateKey): CycleProgress {
  const own = entries.filter((e) => e.cycleId === cycle.id);
  const counted = own.filter((e) => inCycle(cycle, e.date));
  const logged = counted.reduce((sum, e) => sum + e.quarters, 0);
  const submitted = counted.filter((e) => e.status === 'submitted').reduce((sum, e) => sum + e.quarters, 0);
  const totalDays = daysBetween(cycle.start, cycle.end) + 1;
  const elapsedDays = Math.min(totalDays, Math.max(0, daysBetween(cycle.start, today) + 1));
  const daysLeft = daysBetween(today, cycle.end);
  const timeFraction = elapsedDays / totalDays;
  const req = cycle.requiredQuarters;
  const remaining = req === null ? null : Math.max(0, req - logged);
  let status: CycleStatus;
  if (req === null) status = 'noTarget';
  else if (logged >= req) status = 'complete';
  else if (daysLeft < 0) status = 'endedShort';
  else if (req * timeFraction - logged > req * PACE_TOLERANCE) status = 'behind';
  else status = 'onPace';
  return {
    cycle,
    loggedQuarters: logged,
    submittedQuarters: submitted,
    remainingQuarters: remaining,
    entryCount: own.length,
    outsideCount: own.length - counted.length,
    totalDays,
    elapsedDays,
    daysLeft,
    timeFraction,
    creditFraction: req === null ? null : Math.min(1, logged / req),
    paceQuartersPerMonth: remaining === null ? null : requiredPace(remaining, daysLeft),
    status,
  };
}

/**
 * First date on which, with no new credits logged, the cycle would read "behind".
 * Null when there is no target, it is already complete/behind, or it would never fall behind before the end.
 */
export function behindFrom(cycle: Cycle, loggedQuarters: number, today: DateKey): DateKey | null {
  const req = cycle.requiredQuarters;
  if (req === null || loggedQuarters >= req) return null;
  const totalDays = daysBetween(cycle.start, cycle.end) + 1;
  // behind when req * elapsed / total > logged + tolerance  ⇔  elapsed > (logged + tol) * total / req
  const threshold = ((loggedQuarters + req * PACE_TOLERANCE) * totalDays) / req;
  const elapsed = Math.floor(threshold) + 1;
  if (elapsed > totalDays) return null;
  const date = addDays(cycle.start, elapsed - 1);
  return daysBetween(today, date) > 0 ? date : null;
}

export interface CycleYear {
  readonly index: number;
  readonly start: DateKey;
  readonly end: DateKey;
  readonly loggedQuarters: number;
  readonly met: boolean | null;
  readonly current: boolean;
}

/** Splits a cycle into owner-defined cycle years (anniversaries of the start) for an annual minimum. */
export function cycleYears(cycle: Cycle, entries: readonly CreditEntry[], minQuarters: number | null, today: DateKey): CycleYear[] {
  const years: CycleYear[] = [];
  for (let i = 0; i < 10; i++) {
    const start = addMonths(cycle.start, 12 * i);
    if (daysBetween(start, cycle.end) < 0) break;
    const nextStart = addMonths(cycle.start, 12 * (i + 1));
    const end = daysBetween(addDays(nextStart, -1), cycle.end) < 0 ? cycle.end : addDays(nextStart, -1);
    const logged = entries
      .filter((e) => e.cycleId === cycle.id && inCycle({ start, end }, e.date))
      .reduce((sum, e) => sum + e.quarters, 0);
    years.push({
      index: i + 1, start, end, loggedQuarters: logged,
      met: minQuarters === null ? null : logged >= minQuarters,
      current: inCycle({ start, end }, today),
    });
  }
  return years;
}

export function openCycle(certId: string, cycles: readonly Cycle[]): Cycle | null {
  return cycles.find((c) => c.certId === certId && c.closedOn === null) ?? null;
}

export function cyclesFor(certId: string, cycles: readonly Cycle[]): Cycle[] {
  return cycles.filter((c) => c.certId === certId).sort((a, b) => b.start.localeCompare(a.start));
}

/**
 * Starts a new cycle: closes the open one (dated `today`) and appends the new open cycle.
 * Entries are untouched — they stay attached to the cycle they were logged against.
 */
export function startNextCycle(cycles: readonly Cycle[], next: Cycle, today: DateKey): Cycle[] {
  const made = makeCycle({ ...next, closedOn: null });
  const current = openCycle(made.certId, cycles);
  if (!current) throw new RangeError('This certification has no open cycle');
  if (cycles.some((c) => c.id === made.id)) throw new RangeError('That cycle already exists');
  if (daysBetween(current.start, made.start) <= 0) throw new RangeError('The new cycle must start after the current one started');
  assertDateKey(today);
  return [...cycles.map((c) => (c.id === current.id ? { ...c, closedOn: today } : c)), made];
}

/** Suggested next cycle: starts the day after the current end and repeats the same length and requirement. */
export function suggestNextCycle(current: Cycle): Pick<Cycle, 'start' | 'end' | 'requiredQuarters'> {
  const start = addDays(current.end, 1);
  // When the current cycle is a whole number of calendar months, repeat that many months; otherwise repeat its day length.
  for (let months = 1; months <= 120; months++) {
    if (addMonths(current.start, months) === start) {
      return { start, end: addDays(addMonths(start, months), -1), requiredQuarters: current.requiredQuarters };
    }
  }
  return { start, end: addDays(start, daysBetween(current.start, current.end)), requiredQuarters: current.requiredQuarters };
}

export interface CategoryTotal {
  readonly category: Category;
  readonly quarters: number;
}

/** Quarter-credits per category for one cycle, counting only entries dated inside it. Categories with zero are omitted. */
export function categoryTotals(cycle: Cycle, entries: readonly CreditEntry[]): CategoryTotal[] {
  const sums = new Map<Category, number>();
  for (const e of entries) {
    if (e.cycleId !== cycle.id || !inCycle(cycle, e.date)) continue;
    sums.set(e.category, (sums.get(e.category) ?? 0) + e.quarters);
  }
  return CATEGORIES.flatMap((category) => {
    const quarters = sums.get(category) ?? 0;
    return quarters > 0 ? [{ category, quarters }] : [];
  });
}

export interface EntryDraft {
  readonly date: DateKey;
  readonly title: string;
  readonly provider: string;
  readonly category: Category;
  readonly quarters: number;
  readonly evidence: string;
  readonly note: string;
  readonly status: EntryStatus;
}

/** Copies the reusable fields of an entry into a new draft dated `today`, with evidence and note cleared and status 'logged'. */
export function repeatDraft(entry: CreditEntry, today: DateKey): EntryDraft {
  return {
    date: assertDateKey(today),
    title: entry.title,
    provider: entry.provider,
    category: entry.category,
    quarters: entry.quarters,
    evidence: '',
    note: '',
    status: 'logged',
  };
}

export interface EvidenceGaps {
  readonly count: number;
  readonly quarters: number;
}

/** Counted in-cycle entries that have no evidence (blank or whitespace-only), with their total quarters. */
export function evidenceGaps(cycle: Cycle, entries: readonly CreditEntry[]): EvidenceGaps {
  const missing = entries.filter((e) => e.cycleId === cycle.id && inCycle(cycle, e.date) && e.evidence.trim() === '');
  return { count: missing.length, quarters: missing.reduce((sum, e) => sum + e.quarters, 0) };
}

// ───────────────────────── Summaries & wording ─────────────────────────

export interface CertSummary {
  readonly cert: Certification;
  readonly progress: CycleProgress | null;
  readonly archivedCycles: number;
  readonly feeDaysLeft: number | null;
}

const STATUS_ORDER: Readonly<Record<CycleStatus, number>> = { endedShort: 0, behind: 1, onPace: 2, noTarget: 3, complete: 4 };

export function summarize(certs: readonly Certification[], cycles: readonly Cycle[], entries: readonly CreditEntry[], today: DateKey): CertSummary[] {
  return certs
    .map((cert) => {
      const open = openCycle(cert.id, cycles);
      return {
        cert,
        progress: open ? cycleProgress(open, entries, today) : null,
        archivedCycles: cycles.filter((c) => c.certId === cert.id && c.closedOn !== null).length,
        feeDaysLeft: cert.feeDue ? daysBetween(today, cert.feeDue) : null,
      };
    })
    .sort((a, b) => (a.progress ? STATUS_ORDER[a.progress.status] : 9) - (b.progress ? STATUS_ORDER[b.progress.status] : 9)
      || (a.progress?.cycle.end ?? '9999').localeCompare(b.progress?.cycle.end ?? '9999')
      || a.cert.name.localeCompare(b.cert.name));
}

export function describeDaysLeft(daysLeft: number): string {
  if (daysLeft < -1) return `Ended ${Math.abs(daysLeft)} days ago`;
  if (daysLeft === -1) return 'Ended yesterday';
  if (daysLeft === 0) return 'Ends today';
  if (daysLeft === 1) return 'Ends tomorrow';
  return `${daysLeft} days left`;
}

export function describeFee(feeDaysLeft: number | null): string | null {
  if (feeDaysLeft === null) return null;
  if (feeDaysLeft < 0) return `Fee date passed ${Math.abs(feeDaysLeft)} day${feeDaysLeft === -1 ? '' : 's'} ago`;
  if (feeDaysLeft === 0) return 'Fee due today';
  return `Fee due in ${feeDaysLeft} day${feeDaysLeft === 1 ? '' : 's'}`;
}

export function describePace(progress: Pick<CycleProgress, 'status' | 'paceQuartersPerMonth' | 'remainingQuarters'>): string {
  switch (progress.status) {
    case 'noTarget': return 'No credit target set';
    case 'complete': return 'Target reached in your log';
    case 'endedShort': return `Cycle ended ${formatCredits(progress.remainingQuarters ?? 0)} short in your log`;
    case 'onPace':
    case 'behind':
      return progress.paceQuartersPerMonth === null ? '' : `Needs ${formatCredits(progress.paceQuartersPerMonth)} credits / month`;
  }
}

/** Plain-language sentence for screen readers that stands in for the gauge. */
export function describeGauge(p: Pick<CycleProgress, 'loggedQuarters' | 'creditFraction' | 'timeFraction' | 'cycle'>): string {
  const time = `${Math.round(p.timeFraction * 100)} percent of the cycle has passed`;
  if (p.creditFraction === null || p.cycle.requiredQuarters === null) {
    return `${creditsText(p.loggedQuarters)} credits logged, no target set. ${time}.`;
  }
  return `${creditsText(p.loggedQuarters)} of ${creditsText(p.cycle.requiredQuarters)} credits logged, ${Math.round(p.creditFraction * 100)} percent. ${time}.`;
}

// ───────────────────────── CSV evidence ledger ─────────────────────────

/** CSV cell with spreadsheet formula-injection protection. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Certification', 'Issuer', 'Credential ID', 'Cycle start', 'Cycle end', 'Cycle state',
  'Date', 'Activity', 'Provider', 'Category', 'Credits', 'Status (owner-set)', 'Inside cycle dates', 'Evidence', 'Note',
] as const;

export function toCSV(certs: readonly Certification[], cycles: readonly Cycle[], entries: readonly CreditEntry[]): string {
  const certById = new Map(certs.map((c) => [c.id, c]));
  const cycleById = new Map(cycles.map((c) => [c.id, c]));
  const rows: string[][] = [[...CSV_HEADER]];
  const sorted = [...entries].sort((a, b) => a.certId.localeCompare(b.certId) || a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  for (const e of sorted) {
    const cert = certById.get(e.certId);
    const cycle = cycleById.get(e.cycleId);
    if (!cert || !cycle) continue;
    rows.push([
      cert.name, cert.issuer, cert.credentialId, cycle.start, cycle.end, cycle.closedOn ? `Archived ${cycle.closedOn}` : 'Current',
      e.date, e.title, e.provider, CATEGORY_LABELS[e.category], formatCredits(e.quarters), ENTRY_STATUS_LABELS[e.status],
      inCycle(cycle, e.date) ? 'Yes' : 'No', e.evidence, e.note,
    ]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ───────────────────────── Backup ─────────────────────────

export const BACKUP_FORMAT = 'certoak-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CERTS = 200;
export const MAX_BACKUP_CYCLES = 2_000;
export const MAX_BACKUP_ENTRIES = 50_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly certifications: readonly Certification[];
  readonly cycles: readonly Cycle[];
  readonly entries: readonly CreditEntry[];
}

export function makeBackup(certifications: readonly Certification[], cycles: readonly Cycle[], entries: readonly CreditEntry[], now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), certifications, cycles, entries };
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Record<string, unknown>;
}

function str(r: Record<string, unknown>, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

function nullableStr(r: Record<string, unknown>, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}

function nullableNumber(r: Record<string, unknown>, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function num(r: Record<string, unknown>, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Validates the whole backup — shapes, bounds, ids, links and one open cycle per certification — before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a CertOak backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT) throw new RangeError('This file is not a CertOak backup');
  if (typeof root.version !== 'number') throw new RangeError('This file is not a CertOak backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of CertOak');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  if (!Array.isArray(root.certifications) || !Array.isArray(root.cycles) || !Array.isArray(root.entries)) throw new RangeError('Backup is incomplete');
  if (root.certifications.length > MAX_BACKUP_CERTS || root.cycles.length > MAX_BACKUP_CYCLES || root.entries.length > MAX_BACKUP_ENTRIES) {
    throw new RangeError('Backup is too large');
  }

  const certifications = root.certifications.map((v) => {
    const r = asRecord(v, 'Certification');
    return makeCertification({
      id: str(r, 'id'), issuer: str(r, 'issuer'), name: str(r, 'name'), credentialId: str(r, 'credentialId'),
      earnedOn: nullableStr(r, 'earnedOn'), annualMinQuarters: nullableNumber(r, 'annualMinQuarters'),
      feeDue: nullableStr(r, 'feeDue'), feeMinor: nullableNumber(r, 'feeMinor'), notes: str(r, 'notes'),
    });
  });
  assertUnique(certifications.map((c) => c.id), 'certifications');
  const certIds = new Set(certifications.map((c) => c.id));

  const cycles = root.cycles.map((v) => {
    const r = asRecord(v, 'Cycle');
    return makeCycle({
      id: str(r, 'id'), certId: str(r, 'certId'), start: str(r, 'start'), end: str(r, 'end'),
      requiredQuarters: nullableNumber(r, 'requiredQuarters'), closedOn: nullableStr(r, 'closedOn'),
    });
  });
  assertUnique(cycles.map((c) => c.id), 'cycles');
  if (cycles.some((c) => !certIds.has(c.certId))) throw new RangeError('Backup has cycles for a missing certification');
  for (const id of certIds) {
    if (cycles.filter((c) => c.certId === id && c.closedOn === null).length !== 1) {
      throw new RangeError('Each certification in a backup needs exactly one current cycle');
    }
  }
  const cycleById = new Map(cycles.map((c) => [c.id, c]));

  const entries = root.entries.map((v) => {
    const r = asRecord(v, 'Credit entry');
    return makeEntry({
      id: str(r, 'id'), certId: str(r, 'certId'), cycleId: str(r, 'cycleId'), date: str(r, 'date'),
      title: str(r, 'title'), provider: str(r, 'provider'), category: str(r, 'category') as Category,
      quarters: num(r, 'quarters'), evidence: str(r, 'evidence'), note: str(r, 'note'), status: str(r, 'status') as EntryStatus,
    });
  });
  assertUnique(entries.map((e) => e.id), 'credit entries');
  for (const e of entries) {
    const cycle = cycleById.get(e.cycleId);
    if (!certIds.has(e.certId) || !cycle) throw new RangeError('Backup has credit entries for a missing certification or cycle');
    if (cycle.certId !== e.certId) throw new RangeError('Backup has credit entries linked to the wrong certification');
  }

  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, certifications, cycles, entries };
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}
