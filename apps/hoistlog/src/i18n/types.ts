/**
 * Every user-facing English string in HoistLog. Each language implements all of it, so a missing string is a type error.
 *
 * Plain text is `string`. A phrase that mixes values and words is a function that returns the whole sentence, so each
 * language owns its word order and plural forms. Numbers are passed as numbers. Dates are `YYYY-MM-DD` text. Text the
 * user typed (building, unit and task names, addresses, notes, findings, registry numbers) is never translated.
 * CSV headers and the CSV and backup file contents stay English, because spreadsheets are shared with offices.
 */
import type { DateKey } from '../domain/dates.ts';
import type { Priority, UnitType } from '../domain/model.ts';
import type { Counts, TaskState, TaskStatus } from '../domain/route.ts';

/** Field and record names as the domain writes them. The English name is the key `localizeError` matches on. */
export type FieldName =
  | 'Building name' | 'Address' | 'Access notes' | 'Unit designation' | 'Registry number' | 'Capacity' | 'Floors served'
  | 'Task name' | 'Work notes' | 'Finding' | 'Resolution'
  | 'Backup' | 'Template' | 'Building' | 'Unit' | 'Task' | 'Visit' | 'Completed task';

/** Backup collection names, as the backup reader writes them in "Backup has duplicate ...". */
export type BackupCollection = 'templates' | 'buildings' | 'units' | 'tasks' | 'visits' | 'findings';

/** Messages the domain and file services throw. `localizeError` maps the English text onto these entries. */
export interface ErrorMessages {
  missingId: string;
  unknownUnitType: string;
  unknownPriority: string;
  tooManyTasks: string;
  taskListedTwice: string;
  intervalFormat: string;
  /** "Interval must be a whole number of months from 1 to 120". */
  intervalRange: (min: number, max: number) => string;
  resolutionNeeded: string;
  closeBeforeOpen: string;
  resolutionNotClosed: string;
  findingAlreadyClosed: string;
  dateFormat: string;
  dateNotExist: string;
  notABackup: string;
  backupNewer: string;
  backupVersion: string;
  backupTooLarge: string;
  backupIncomplete: string;
  backupUnitNoBuilding: string;
  backupTaskNoUnit: string;
  backupVisitNoUnit: string;
  backupVisitWrongBuilding: string;
  backupVisitOtherTask: string;
  backupFindingNoUnit: string;
  backupFindingWrongBuilding: string;
  backupFindingWrongVisit: string;
  /** "Backup has duplicate ..." with the collection name already translated. */
  backupDuplicate: (collection: string) => string;
  /** "Backup field X is missing". The key is the technical field name from the file. */
  backupFieldMissing: (key: string) => string;
  backupFieldNotText: (key: string) => string;
  backupFieldNotNumber: (key: string) => string;
  backupFieldNotBoolean: (key: string) => string;
  /** "Building name is required", with the field name already translated. */
  fieldRequired: (field: string) => string;
  fieldTooLong: (field: string, max: number) => string;
  /** "Backup is not valid", "Unit is not valid" and similar. */
  recordNotValid: (field: string) => string;
  fileSharingUnavailable: string;
  fileTooLarge: string;
  recordsCouldNotOpen: string;
}

export interface Strings {
  // ───────────── Shared words and record names ─────────────
  /** Status words, upper case in English. Shown on status tags and spoken on task rows and in the route. */
  status: Readonly<Record<TaskStatus, string>>;
  /** Short status words for the 88pt shaft cells. */
  statusShort: Readonly<Record<TaskStatus, string>>;
  /** Status as screen readers say it in a task row, e.g. "Due this month". */
  statusSpoken: Readonly<Record<TaskStatus, string>>;
  /** Unit type names, e.g. "Traction", "MRL", "LULA". */
  unitTypes: Readonly<Record<UnitType, string>>;
  /** Three-letter unit type codes on shaft heads. Short English abbreviations, translate with the type names. */
  unitTypeCodes: Readonly<Record<UnitType, string>>;
  /** Priority words, e.g. "Low", "Medium", "High". */
  priorities: Readonly<Record<Priority, string>>;
  /** Field and record names used inside validation messages, keyed by the English name. */
  fieldNames: Readonly<Record<FieldName, string>>;
  /** Backup collection names used inside "Backup has duplicate ...". */
  collectionNames: Readonly<Record<BackupCollection, string>>;
  errorMessages: ErrorMessages;

  /** Full month name for a date key, e.g. "December" for 2026-12-01. */
  monthName: (key: DateKey) => string;
  /** Sentence for a task's due date, e.g. "Due tomorrow (2026-12-06)". Same logic as the domain describeDue. */
  describeDue: (state: TaskState) => string;
  /** Counts line, e.g. "2 overdue · 3 due this month". Zero parts are left out. */
  describeCounts: (c: Counts, unitCount?: number) => string;
  /** Recurrence text, e.g. "Every month", "Every 2 years". */
  intervalText: (months: number) => string;
  /** "1 unit" or "3 units". */
  unitCount: (n: number) => string;
  /** Notification title for a monthly summary. The brand name stays as it is. */
  summaryTitle: (month: string) => string;
  /** Notification body for a monthly summary: tasks due or overdue by month end, and open findings. */
  summaryBody: (due: number, open: number, month: string) => string;
  /** Spoken label of a unit: designation, type, then each task line. */
  unitSpoken: (designation: string, type: string, taskLines: readonly string[]) => string;
  /** One task inside a spoken unit, e.g. "Annual test, overdue". */
  taskSpoken: (name: string, status: string) => string;

  // ───────────── Shared controls and words ─────────────
  common: {
    cancel: string;
    close: string;
    clear: string;
    /** Spoken name of a clear button beside an optional date, e.g. "Clear Last done". */
    clearField: (label: string) => string;
    /** Spoken name of the banner dismiss button. */
    dismissMessage: string;
    delete: string;
    /** Spoken name of an icon-only edit button, e.g. "Edit Main St". */
    editNamed: (name: string) => string;
    saveChanges: string;
    /** Multi-select row word when the box is ticked. Upper case in English. */
    done: string;
    /** Multi-select row word when the box is empty. Upper case in English. */
    notDone: string;
    /** Word on a chosen single-select row. Upper case in English. */
    selected: string;
    somethingWrong: string;
    /** Spoken label on the spinner while records load. */
    loadingRecords: string;
    /** Banner text when the records cannot be opened. The detail is the localized error. */
    recordsNotOpened: (detail: string) => string;
    /** Button on the missing-record screens. Visible label, max 3 words. */
    backToRoute: string;
    buildingGone: string;
    unitGone: string;
    findingGone: string;
    /** Fallback name for a building when it is missing. */
    buildingWord: string;
    /** Fallback name for a unit when it is missing. */
    unitWord: string;
    logVisit: string;
    /** Placeholder in a date button before a date is chosen, e.g. "Choose a date". */
    chooseDate: string;
    /** Shown in a date button's spoken label when a date is empty. */
    notSet: string;
    opensDatePicker: string;
    /** "Label: value" for a date button's spoken label. */
    fieldValue: (label: string, value: string) => string;
    /** Settings row footer, e.g. "Version 1.2.0". */
    version: (v: string) => string;
  };

  // ───────────── Stack screen titles (app/_layout.tsx) ─────────────
  titles: {
    route: string;
    building: string;
    unit: string;
    task: string;
    addTasks: string;
    visit: string;
    finding: string;
    templates: string;
    template: string;
    settings: string;
  };

  // ───────────── Route (app/index.tsx) ─────────────
  route: {
    title: string;
    note: string;
    /** Condensed reference line above the title, e.g. "HOISTLOG · 2027-01-02". */
    reference: (date: string) => string;
    overdue: string;
    /** Counter label, spoken and shown in upper case. */
    dueThisMonth: string;
    openFindings: string;
    buildingsSection: string;
    emptyTitle: string;
    emptyHint: string;
    addFirstBuilding: string;
    addBuilding: string;
    /** Route row spoken hint. */
    opensBuilding: string;
  };

  // ───────────── Building (app/building/[id].tsx and building-form.tsx) ─────────────
  building: {
    /** Banner that shows the access notes, e.g. "Access: Ask the desk". */
    accessLine: (notes: string) => string;
    addUnit: string;
    sectionUnits: string;
    emptyUnitsTitle: string;
    emptyUnitsHint: string;
    sectionFindings: string;
    noFindings: string;
    sectionRecentVisits: string;
    noVisits: string;
    fieldName: string;
    namePlaceholder: string;
    fieldAddress: string;
    addressPlaceholder: string;
    fieldAccessNotes: string;
    accessNotesPlaceholder: string;
    accessNotesHelp: string;
    saveBuilding: string;
    saveFailed: string;
    deleteThis: string;
    deleteAction: string;
    deleteFailed: string;
    /** Alert title, e.g. "Delete Main St?". */
    deleteTitle: (name: string) => string;
    /** Alert message with the counts that will be removed with the building. */
    deleteBody: (units: number, visits: number, findings: number) => string;
  };

  // ───────────── Unit (app/unit/[id].tsx and unit-form.tsx) ─────────────
  unit: {
    sectionTasks: string;
    emptyTasksTitle: string;
    emptyTasksHint: string;
    addFromTemplates: string;
    addCustomTask: string;
    sectionFindings: string;
    noFindings: string;
    sectionVisitHistory: string;
    noVisits: string;
    /** Identity line pieces, joined with a middle dot. */
    registry: (value: string) => string;
    capacity: (value: string) => string;
    floors: (value: string) => string;
    /** Task row meta line: "Every month · last done 2026-11-05". */
    intervalLastDone: (interval: string, date: string) => string;
    /** Spoken label of a task row on the unit screen. Status is the spoken status word. */
    taskRow: (name: string, interval: string, lastDone: string | null, due: string, status: string) => string;
    editTaskHint: string;
    fieldDesignation: string;
    designationPlaceholder: string;
    fieldType: string;
    fieldRegistry: string;
    registryPlaceholder: string;
    fieldCapacity: string;
    capacityPlaceholder: string;
    fieldFloors: string;
    floorsPlaceholder: string;
    saveUnit: string;
    saveFailed: string;
    deleteThis: string;
    deleteAction: string;
    deleteFailed: string;
    deleteTitle: (name: string) => string;
    /** Alert message with the task, visit and finding counts that go with the unit. */
    deleteBody: (tasks: number, visits: number, findings: number) => string;
    opensUnit: string;
    /** Shaft cell for a unit with no tasks. Upper case in English. */
    noTasksShort: string;
    /** List line for a unit with no tasks. */
    noTasksYet: string;
    unitsInBuilding: string;
  };

  // ───────────── Visit (app/visit-form.tsx) ─────────────
  visit: {
    save: string;
    saveFailed: string;
    chooseBuildingAndUnit: string;
    chooseVisitDate: string;
    future: string;
    nothingRecorded: string;
    sectionBuilding: string;
    addUnitFirst: string;
    sectionUnit: string;
    fieldVisitDate: string;
    sectionTasksCompleted: string;
    pickDueTasks: string;
    /** Spoken hint on the pick button. */
    pickDueHint: (count: number) => string;
    noTasks: string;
    /** Task row detail: "Overdue · Overdue by 1 day (due ...)". */
    taskDetail: (status: string, due: string) => string;
    callback: string;
    fieldWorkNotes: string;
    workNotesPlaceholder: string;
    /** Shown as a tag on a visit in the log. Upper case in English. */
    callbackWord: string;
    /** Log row text when no task was completed. */
    noTasksDone: string;
    /** Spoken label of a logged visit. `done` is the task names joined by commas, empty when none. */
    visitSpoken: (date: string, unit: string, callback: boolean, done: string, notes: string) => string;
    deleteTitle: string;
    /** Alert message when a visit is deleted. */
    deleteBody: (date: string) => string;
    deleteAction: string;
    deleteOn: (date: string) => string;
  };

  // ───────────── Finding (app/finding/[id].tsx, FindingDraft, finding rows) ─────────────
  finding: {
    chooseCloseDate: string;
    closeDateFuture: string;
    saveFailed: string;
    deleteTitle: string;
    deleteBody: string;
    deleteAction: string;
    deleteFailed: string;
    deleteThis: string;
    /** "Building · Unit", on the finding screen. */
    place: (building: string, unit: string) => string;
    /** Open finding header line: "Building · Unit · OPEN since 2026-12-01". */
    openLine: (building: string, unit: string, openedOn: string) => string;
    closedBanner: (closedOn: string) => string;
    /** Closed finding line: "Medium priority · opened 2026-12-01 · red-tagged ...". */
    closedMeta: (priority: string, openedOn: string, redTagged: boolean) => string;
    sectionFinding: string;
    sectionResolution: string;
    sectionClose: string;
    fieldFinding: string;
    fieldPriority: string;
    redTaggedToggle: string;
    redTaggedHelp: string;
    fieldClosedOn: string;
    fieldResolution: string;
    resolutionPlaceholder: string;
    closeFinding: string;
    closeFindingHint: string;
    /** Flag text for a red-tagged finding. Upper case in English. */
    redTaggedWords: string;
    openWord: string;
    closedWord: string;
    opensFinding: string;
    /** Sub line on a finding row, e.g. "Opened 2026-12-01 · closed 2026-12-05". */
    openedLine: (openedOn: string, closedOn: string | null) => string;
    /** Spoken label of a finding row. `meta` is the joined status words. */
    findingSpoken: (unit: string, description: string, meta: string, openedOn: string) => string;
    /** Spoken label of a finding drafted on a visit. */
    draftSpoken: (priority: string, redTagged: boolean, description: string) => string;
    newFindings: string;
    draftPlaceholder: string;
    addThisFinding: string;
    removeAction: string;
    /** Spoken name of the remove button on a drafted finding. */
    removeFinding: (description: string) => string;
    draftNotValid: string;
  };

  // ───────────── Settings (app/settings.tsx) ─────────────
  settings: {
    sectionTemplates: string;
    templatesNote: string;
    editTemplates: string;
    sectionReminder: string;
    monthlySummary: string;
    summaryHelp: string;
    summaryOn: string;
    summaryOff: string;
    notificationsOff: string;
    sectionRecords: string;
    recordsNote: string;
    exportVisits: string;
    exportVisitsHint: string;
    exportedVisits: (n: number) => string;
    exportTasks: string;
    exportTasksHint: string;
    exportedTasks: (n: number) => string;
    exportFindings: string;
    exportedFindings: (n: number) => string;
    saveBackup: string;
    restoreBackup: string;
    deleteAllRecords: string;
    /** Restore confirmation text with the counts in the backup. */
    backupSummary: (c: { buildings: number; units: number; tasks: number; visits: number; findings: number }) => string;
    replaceTitle: string;
    replace: string;
    restoreCancelled: string;
    backupRestored: string;
    deleteAllTitle: string;
    deleteAllBody: string;
    continue: string;
    deleteEverythingTitle: string;
    deleteEverythingBody: string;
    deleteEverything: string;
    allDeleted: string;
    sectionAbout: string;
    aboutBody: string;
    accessNotesNote: string;
    privacy: string;
    support: string;
  };

  // ───────────── Task templates (app/templates.tsx and template-form.tsx) ─────────────
  templates: {
    banner: string;
    intro: string;
    none: string;
    /** Spoken label of a template row. */
    rowSpoken: (name: string, interval: string) => string;
    editHint: string;
    addTemplate: string;
    addStarters: string;
    addStartersHint: string;
    saveTemplate: string;
    saveFailed: string;
    deleteTitle: (name: string) => string;
    deleteBody: string;
    deleteAction: string;
    deleteFailed: string;
    deleteThis: string;
    intervalHelp: string;
  };

  // ───────────── Task forms and the task picker (shared by unit and task screens) ─────────────
  tasks: {
    fieldName: string;
    nameExample: string;
    /** Example name on the task form. */
    taskNameExample: string;
    fieldInterval: string;
    intervalPlaceholder: string;
    intervalPrompt: string;
    /** Help under the interval field on a unit task. */
    taskIntervalHelp: string;
    fieldLastDone: string;
    lastDoneHelp: string;
    lastDoneFuture: string;
    saveTask: string;
    saveFailed: string;
    deleteThis: string;
    deleteTitle: (name: string) => string;
    deleteBody: string;
    deleteAction: string;
    deleteFailed: string;
    /** Label on the add button in the picker. 0 gives "Add tasks", otherwise "Add 2 tasks". */
    addTasksLabel: (n: number) => string;
    chooseOneTask: string;
    pickerSaveFailed: string;
    pickerIntro: (designation: string) => string;
    templatesEmpty: string;
    onUnitWord: string;
    alreadyOnUnit: string;
    fieldLastDoneAll: string;
    lastDoneAllHelp: string;
  };

  // ───────────── Table row labels on route and building screens ─────────────
  panels: {
    /** Route row spoken label: "Main St. 3 units. 2 overdue." */
    buildingSpoken: (name: string, units: string, counts: string) => string;
  };

  // ───────────── Controls used everywhere ─────────────
  controls: {
    /** Spoken hint on the date picker button. */
    dateButtonHint: string;
  };

  /** Notification channel name (Android settings) for the monthly summary. */
  notifications: {
    channelName: string;
  };

  /** Titles of the system share sheet for exported and saved files. */
  sharing: {
    exportVisits: string;
    exportTasks: string;
    exportFindings: string;
    saveBackup: string;
  };
}
