import { assertDateKey } from './dates.ts';
import { cleanText } from './text.ts';
import {
  DEFAULT_SETTINGS, MAX_LEAD_DAYS, MAX_NAME, MAX_NOTE, MAX_SHORT, MAX_STAMP, MAX_WINDOW_DAYS, PROCESSES, RESULTS,
  type Dataset, type DefectType, type Project, type Qualification, type Settings, type Ticket, type Welder,
} from './types.ts';

export function makeWelder(input: Welder): Welder {
  if (!input.id) throw new RangeError('Missing id');
  return {
    id: input.id,
    stamp: cleanText(input.stamp, MAX_STAMP, 'Stamp ID', true),
    name: cleanText(input.name, MAX_NAME, 'Name', true),
    notes: cleanText(input.notes, MAX_NOTE, 'Notes'),
  };
}

export function makeQualification(input: Qualification): Qualification {
  if (!input.id || !input.welderId) throw new RangeError('Missing id');
  if (!PROCESSES.includes(input.process)) throw new RangeError('Unknown process');
  return {
    id: input.id,
    welderId: input.welderId,
    process: input.process,
    positions: cleanText(input.positions, MAX_SHORT, 'Positions'),
    qualifiedOn: assertDateKey(input.qualifiedOn),
    note: cleanText(input.note, MAX_NOTE, 'Note'),
  };
}

export function makeProject(input: Project): Project {
  if (!input.id) throw new RangeError('Missing id');
  return { id: input.id, name: cleanText(input.name, MAX_NAME, 'Project name', true), notes: cleanText(input.notes, MAX_NOTE, 'Notes') };
}

export function makeDefectType(input: DefectType): DefectType {
  if (!input.id) throw new RangeError('Missing id');
  return { id: input.id, label: cleanText(input.label, MAX_SHORT, 'Defect type', true) };
}

export function makeTicket(input: Ticket): Ticket {
  if (!input.id || !input.projectId || !input.welderId) throw new RangeError('Missing id');
  if (!PROCESSES.includes(input.process)) throw new RangeError('Unknown process');
  if (!RESULTS.includes(input.result)) throw new RangeError('Result must be ACCEPT or REJECT');
  const defect = cleanText(input.defect, MAX_SHORT, 'Defect type');
  if (input.result === 'REJECT' && !defect) throw new RangeError('Choose a defect type for a rejected weld');
  if (input.result === 'ACCEPT' && defect) throw new RangeError('An accepted weld has no defect type');
  if (input.correctsId === input.id) throw new RangeError('A ticket cannot correct itself');
  if (Number.isNaN(Date.parse(input.loggedAt))) throw new RangeError('Ticket has no valid logged time');
  return {
    id: input.id,
    projectId: input.projectId,
    jointId: cleanText(input.jointId, MAX_SHORT, 'Joint ID', true),
    date: assertDateKey(input.date),
    welderId: input.welderId,
    process: input.process,
    position: cleanText(input.position, MAX_SHORT, 'Position'),
    wps: cleanText(input.wps, MAX_SHORT, 'WPS reference'),
    result: input.result,
    defect,
    note: cleanText(input.note, MAX_NOTE, 'Note'),
    correctsId: input.correctsId || null,
    loggedAt: input.loggedAt,
  };
}

/** Strict whole-number parsing for day counts. Rejects signs, decimals, exponents and blanks. */
export function parseDays(text: string, label: string, min: number, max: number): number {
  const raw = text.trim();
  if (!/^\d{1,5}$/.test(raw)) throw new RangeError(`${label} must be a whole number of days`);
  const n = Number(raw);
  if (n < min || n > max) throw new RangeError(`${label} must be between ${min} and ${max} days`);
  return n;
}

export function makeSettings(input: Settings): Settings {
  const ok = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
  if (!ok(input.windowDays, 1, MAX_WINDOW_DAYS)) throw new RangeError(`Continuity window must be between 1 and ${MAX_WINDOW_DAYS} days`);
  if (!ok(input.leadDays, 0, MAX_LEAD_DAYS)) throw new RangeError(`Reminder lead time must be between 0 and ${MAX_LEAD_DAYS} days`);
  return { windowDays: input.windowDays, leadDays: input.leadDays };
}

export const normalizeKey = (value: string): string => value.trim().toLocaleLowerCase();

function assertUnique(values: readonly string[], message: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(message);
}

/** True when the ticket has been corrected by a later ticket and so no longer counts. */
export function supersededIds(tickets: readonly Ticket[]): Set<string> {
  const out = new Set<string>();
  for (const t of tickets) if (t.correctsId) out.add(t.correctsId);
  return out;
}

function assertCorrections(tickets: readonly Ticket[]): void {
  const byId = new Map(tickets.map((t) => [t.id, t]));
  const targets: string[] = [];
  for (const t of tickets) {
    if (!t.correctsId) continue;
    if (!byId.has(t.correctsId)) throw new RangeError('A correction refers to a ticket that is not in the records');
    targets.push(t.correctsId);
  }
  assertUnique(targets, 'A ticket can be corrected only once');
  for (const t of tickets) {
    const seen = new Set<string>([t.id]);
    let next = t.correctsId ? byId.get(t.correctsId) : undefined;
    while (next) {
      if (seen.has(next.id)) throw new RangeError('Corrections form a loop');
      seen.add(next.id);
      next = next.correctsId ? byId.get(next.correctsId) : undefined;
    }
  }
}

/** Validates the whole collection: shapes, uniqueness, foreign keys, corrections and settings. Throws on the first problem. */
export function validateDataset(data: Dataset): Dataset {
  const welders = data.welders.map(makeWelder);
  assertUnique(welders.map((w) => w.id), 'Duplicate welder ids');
  assertUnique(welders.map((w) => normalizeKey(w.stamp)), 'Two welders share the same stamp ID');
  const welderIds = new Set(welders.map((w) => w.id));

  const qualifications = data.qualifications.map(makeQualification);
  assertUnique(qualifications.map((q) => q.id), 'Duplicate qualification ids');
  assertUnique(qualifications.map((q) => `${q.welderId}|${q.process}`), 'A welder has the same process qualified twice');
  if (qualifications.some((q) => !welderIds.has(q.welderId))) throw new RangeError('A qualification belongs to a missing welder');

  const projects = data.projects.map(makeProject);
  assertUnique(projects.map((p) => p.id), 'Duplicate project ids');
  const projectIds = new Set(projects.map((p) => p.id));

  const defectTypes = data.defectTypes.map(makeDefectType);
  assertUnique(defectTypes.map((d) => d.id), 'Duplicate defect type ids');
  assertUnique(defectTypes.map((d) => normalizeKey(d.label)), 'Duplicate defect type names');
  if (defectTypes.length === 0) throw new RangeError('At least one defect type is required');

  const tickets = data.tickets.map(makeTicket);
  assertUnique(tickets.map((t) => t.id), 'Duplicate ticket ids');
  for (const t of tickets) {
    if (!welderIds.has(t.welderId)) throw new RangeError('A ticket belongs to a missing welder');
    if (!projectIds.has(t.projectId)) throw new RangeError('A ticket belongs to a missing project');
  }
  assertCorrections(tickets);
  return { welders, qualifications, projects, defectTypes, tickets, settings: makeSettings(data.settings) };
}

export const EMPTY_DATASET: Dataset = {
  welders: [], qualifications: [], projects: [], defectTypes: [], tickets: [], settings: DEFAULT_SETTINGS,
};

/**
 * Appends a new ticket. Tickets are never replaced: an id that already exists is rejected, and a
 * correction must name an existing, not-yet-corrected ticket. Returns a new array.
 */
export function appendTicket(data: Dataset, ticket: Ticket): readonly Ticket[] {
  const made = makeTicket(ticket);
  if (data.tickets.some((t) => t.id === made.id)) throw new RangeError('Logged tickets cannot be changed');
  if (!data.welders.some((w) => w.id === made.welderId)) throw new RangeError('Choose a welder');
  if (!data.projects.some((p) => p.id === made.projectId)) throw new RangeError('Choose a project');
  if (made.correctsId) {
    if (!data.tickets.some((t) => t.id === made.correctsId)) throw new RangeError('The ticket to correct was not found');
    if (supersededIds(data.tickets).has(made.correctsId)) throw new RangeError('That ticket has already been corrected');
  }
  return [...data.tickets, made];
}

export function assertStampFree(welders: readonly Welder[], candidate: Welder): void {
  const key = normalizeKey(candidate.stamp);
  if (welders.some((w) => w.id !== candidate.id && normalizeKey(w.stamp) === key)) {
    throw new RangeError('Another welder already uses that stamp ID');
  }
}

export function assertProcessFree(quals: readonly Qualification[], candidate: Qualification): void {
  if (quals.some((q) => q.id !== candidate.id && q.welderId === candidate.welderId && q.process === candidate.process)) {
    throw new RangeError('That process is already qualified for this welder');
  }
}

export function assertDefectFree(defects: readonly DefectType[], candidate: DefectType): void {
  const key = normalizeKey(candidate.label);
  if (defects.some((d) => d.id !== candidate.id && normalizeKey(d.label) === key)) throw new RangeError('That defect type is already in the list');
}

/** A welder or project that has tickets cannot be deleted: tickets are permanent records. */
export function ticketCountFor(tickets: readonly Ticket[], key: 'welderId' | 'projectId', id: string): number {
  return tickets.filter((t) => t[key] === id).length;
}
