import type { BackupCollection, ErrorMessages, FieldName, Strings } from './types.ts';

/**
 * Maps the English messages that the domain, backup reader and file services throw onto the current language.
 * Unknown messages come back unchanged, so a library or database error still shows its own text.
 */

/** The keys of `errorMessages` whose entry is a fixed sentence (not a function). */
type FixedKey = { [K in keyof ErrorMessages]: ErrorMessages[K] extends string ? K : never }[keyof ErrorMessages];

const FIXED: ReadonlyMap<string, FixedKey> = new Map<string, FixedKey>([
  ['Missing id', 'missingId'],
  ['Unknown unit type', 'unknownUnitType'],
  ['Unknown priority', 'unknownPriority'],
  ['Too many tasks in one visit', 'tooManyTasks'],
  ['A task is listed twice in one visit', 'taskListedTwice'],
  ['Enter the interval as whole months, like 1, 12 or 60', 'intervalFormat'],
  ['Describe how the finding was resolved before closing it', 'resolutionNeeded'],
  ['A finding cannot close before it was opened', 'closeBeforeOpen'],
  ['Only a closed finding can have a resolution', 'resolutionNotClosed'],
  ['This finding is already closed', 'findingAlreadyClosed'],
  ['Dates must look like 2026-12-04', 'dateFormat'],
  ['That date does not exist', 'dateNotExist'],
  ['This file is not a HoistLog backup', 'notABackup'],
  ['This backup was made by a newer version of HoistLog', 'backupNewer'],
  ['This backup version is not supported', 'backupVersion'],
  ['Backup is too large', 'backupTooLarge'],
  ['Backup is incomplete', 'backupIncomplete'],
  ['Backup has units for a missing building', 'backupUnitNoBuilding'],
  ['Backup has tasks for a missing unit', 'backupTaskNoUnit'],
  ['Backup has visits for a missing unit', 'backupVisitNoUnit'],
  ['Backup has visits linked to the wrong building', 'backupVisitWrongBuilding'],
  ['Backup has a visit that lists a task from another unit', 'backupVisitOtherTask'],
  ['Backup has findings for a missing unit', 'backupFindingNoUnit'],
  ['Backup has findings linked to the wrong building', 'backupFindingWrongBuilding'],
  ['Backup has a finding linked to the wrong visit', 'backupFindingWrongVisit'],
  ['File sharing is not available on this device.', 'fileSharingUnavailable'],
  ['That file is too large to be a HoistLog backup.', 'fileTooLarge'],
  ['Your records could not be opened.', 'recordsCouldNotOpen'],
]);

/** Every field and record name the domain writes into a message. */
const FIELD_NAMES: readonly FieldName[] = [
  'Building name', 'Address', 'Access notes', 'Unit designation', 'Registry number', 'Capacity', 'Floors served',
  'Task name', 'Work notes', 'Finding', 'Resolution',
  'Backup', 'Template', 'Building', 'Unit', 'Task', 'Visit', 'Completed task',
];

const COLLECTIONS: readonly BackupCollection[] = ['templates', 'buildings', 'units', 'tasks', 'visits', 'findings'];

function asFieldName(value: string): FieldName | null {
  return (FIELD_NAMES as readonly string[]).includes(value) ? (value as FieldName) : null;
}

function asCollection(value: string): BackupCollection | null {
  return (COLLECTIONS as readonly string[]).includes(value) ? (value as BackupCollection) : null;
}

/** The text of one capture group; the patterns always have it, so the empty fallback never shows. */
function cap(m: RegExpExecArray, index: number): string {
  return m[index] ?? '';
}

/** Runs `build` only when the captured text is a known field or record name. */
function withField(captured: string, build: (f: FieldName) => string): string | null {
  const field = asFieldName(captured);
  return field === null ? null : build(field);
}

type Template = readonly [RegExp, (s: Strings, m: RegExpExecArray) => string | null];

const TEMPLATES: readonly Template[] = [
  [/^Interval must be a whole number of months from (\d+) to (\d+)$/, (s, m) => s.errorMessages.intervalRange(Number(cap(m, 1)), Number(cap(m, 2)))],
  [/^(.+) is required$/, (s, m) => withField(cap(m, 1), (f) => s.errorMessages.fieldRequired(s.fieldNames[f]))],
  [/^(.+) must be (\d+) characters or fewer$/, (s, m) => withField(cap(m, 1), (f) => s.errorMessages.fieldTooLong(s.fieldNames[f], Number(cap(m, 2))))],
  [/^(.+) is not valid$/, (s, m) => withField(cap(m, 1), (f) => s.errorMessages.recordNotValid(s.fieldNames[f]))],
  [/^Backup has duplicate (templates|buildings|units|tasks|visits|findings)$/, (s, m) => {
    const collection = asCollection(cap(m, 1));
    return collection ? s.errorMessages.backupDuplicate(s.collectionNames[collection]) : null;
  }],
  [/^Backup field (\S+) is missing$/, (s, m) => s.errorMessages.backupFieldMissing(cap(m, 1))],
  [/^Backup field (\S+) is not text$/, (s, m) => s.errorMessages.backupFieldNotText(cap(m, 1))],
  [/^Backup field (\S+) is not a number$/, (s, m) => s.errorMessages.backupFieldNotNumber(cap(m, 1))],
  [/^Backup field (\S+) is not true or false$/, (s, m) => s.errorMessages.backupFieldNotBoolean(cap(m, 1))],
];

/** Returns the message in the language of `s`, or the message unchanged when it is not one of the known texts. */
export function localizeError(message: string, s: Strings): string {
  const fixed = FIXED.get(message);
  if (fixed !== undefined) return s.errorMessages[fixed];
  for (const [pattern, build] of TEMPLATES) {
    const match = pattern.exec(message);
    if (match) {
      const out = build(s, match);
      if (out !== null) return out;
    }
  }
  return message;
}
