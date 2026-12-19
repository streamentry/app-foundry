import type { Band, EventKind, MedState, Span } from '../domain/types.ts';

/** Every user-facing string in LabTrend. Each locale file implements all of it, so a missing string is a type error.
 *  Functions take counts and already-formatted values and return the whole phrase, so each language owns its own
 *  word order and plural forms. Stored data, CSV column headers and backup keys are not here: they stay English. */

/** Names of the record fields that appear in validation messages ("Test name is required"). */
export type FieldLabel =
  | 'Name' | 'Test name' | 'Unit' | 'Lab' | 'Note' | 'Medication name' | 'Dose unit' | 'Schedule'
  | 'Low end of the range' | 'High end of the range' | 'Value' | 'Dose' | 'Dose decimals' | 'Decimals'
  | 'Person' | 'Test' | 'Id' | 'Result' | 'Medication' | 'Settings' | 'Backup';

/** Validation and storage messages. Thrown as `LocalizedError` and turned into text with the app language. */
export interface ErrorMap {
  // Labelled: the argument is the translated field name.
  readonly mustBeText: (field: string) => string;
  readonly required: (field: string) => string;
  readonly tooLong: (field: string) => string;
  readonly badCharacters: (field: string) => string;
  readonly notValid: (field: string) => string;
  readonly outOfRange: (field: string) => string;

  // Settings, ranges and medications
  readonly rangeLowAboveHigh: string;
  readonly doseCount: (max: number) => string;
  readonly oneDosePerDate: string;
  readonly firstDoseOnStart: string;
  readonly endBeforeStart: string;
  readonly endBeforeLastDose: string;
  readonly spanNotValid: string;
  readonly setupFlagNotValid: string;
  readonly medNeedsDose: string;
  readonly medStopped: string;
  readonly doseBeforeStart: string;
  readonly alreadyStopped: string;
  readonly alreadyActive: string;

  // Dates and numbers
  readonly dateFormat: string;
  readonly dateMissing: string;
  readonly enterNumber: string;
  readonly enterNumberLike: string;
  readonly wholeNumbersOnly: string;
  readonly tooManyDecimals: (decimals: number) => string;
  readonly numberTooLarge: string;
  readonly atMostDecimals: (max: number) => string;

  // Backup files
  readonly backupDuplicate: (kind: 'person' | 'test' | 'result' | 'medication' | 'dose') => string;
  readonly backupNoPerson: string;
  readonly testMissingPerson: string;
  readonly resultMissingTest: string;
  readonly medMissingPerson: string;
  readonly backupTooMany: (kind: 'people' | 'tests' | 'results' | 'medications') => string;
  readonly backupTooLarge: string;
  readonly fileTooLarge: string;
  readonly backupNotBackup: string;
  readonly backupVersion: string;
  readonly backupIncomplete: string;
  readonly fieldMissing: (key: string) => string;
  readonly fieldNotNumber: (key: string) => string;
  readonly fieldNotBoolean: (key: string) => string;

  // Stored records
  readonly lastPersonStays: string;
  readonly personGone: string;
  readonly testCannotMove: string;
  readonly decimalsLocked: string;
  readonly testGone: string;
  readonly resultCannotMove: string;
  readonly medicationGone: string;
  readonly medicationCannotMove: string;
  readonly sharingUnavailable: string;
}

export type ErrorCode = keyof ErrorMap;
export type LabelledErrorCode = 'mustBeText' | 'required' | 'tooLong' | 'badCharacters' | 'notValid' | 'outOfRange';

export interface Strings {
  /** The product name, as the Home title and in messages. */
  appName: string;

  // Screen titles in the navigation header (some double as button labels)
  settings: string;
  people: string;
  medications: string;
  summary: string;
  result: string;
  test: string;
  person: string;
  medication: string;
  changeDose: string;
  stopMedication: string;

  // Shared words and controls
  save: string;
  cancel: string;
  continueLabel: string;
  optional: string;
  me: string;
  dismissMessage: string;
  somethingWentWrong: string;
  couldNotSave: string;
  recordsCouldNotOpen: string;
  medicationNotFound: string;
  addTest: string;
  addTestSpoken: string;
  addResult: string;
  addMedication: string;
  addMedicationSpoken: string;
  addPerson: string;
  addPersonSpoken: string;
  deleteAction: string;
  unit: string;
  date: string;
  chooseDate: string;
  notSet: string;
  /** Spoken date button: "Date: 3 Mar 2026" or "Date: not set". `value` is the formatted date or the `notSet` text. */
  dateFieldSpoken: (label: string, value: string) => string;
  opensDatePicker: string;
  decreaseField: (label: string) => string;
  increaseField: (label: string) => string;

  // Home
  openingRecords: string;
  summaryHint: string;
  personGroup: string;
  noTestsYet: string;
  addFirstTestSpoken: string;
  noResultsYet: string;
  addResultSpoken: (test: string) => string;
  recentResults: string;
  testsGroup: string;
  /** Whole phrase for the chart span chips' group. */
  chartSpan: string;
  showChart: string;
  viewAsTable: string;
  showTheChart: string;
  viewResultsTable: string;
  /** Spoken label for a test chip with a direction: "HbA1c, latest up". */
  testChipSpoken: (name: string, direction: string) => string;
  /** Plain words for the latest direction, so it never depends on colour or the symbol alone. */
  directionWords: Readonly<Record<'up' | 'down' | 'same' | 'unit', string>>;

  // Result rows, table and latest value
  opensResultHint: string;
  /** Spoken result row: "HbA1c, 5.7 %, 3 Mar 2026, Within your range". `valueUnit` includes the unit when there is one. */
  resultRowSpoken: (test: string, valueUnit: string, date: string, band: string) => string;
  noResultsInSpan: string;
  resultsAsTable: (test: string) => string;
  noChange: string;
  unitChanged: string;
  resultLineSpoken: (date: string, value: string, change: string) => string;
  eventLineSpoken: (date: string, text: string) => string;
  /** Medication event in the table: "Dose changed: Metformin 500 mg". `dose` is empty for a stop. */
  eventText: (kind: string, name: string, dose: string) => string;
  unitChangedSince: (since: string) => string;
  noChangeSince: (since: string) => string;
  /** "Up 0.3 (+5.26%) since 3 Mar 2026". `percent` is empty when not shown. */
  changeSince: (direction: 'up' | 'down', amount: string, percent: string, since: string) => string;
  latestHeading: (selected: boolean, date: string) => string;
  latestSpoken: (selected: boolean, test: string, value: string, unit: string, date: string, change: string | null) => string;

  // Chart accessibility summary and point label
  oneResultSummary: (value: string) => string;
  movementUnit: string;
  movementUnchanged: (since: string) => string;
  movementSince: (direction: 'up' | 'down', size: string, since: string) => string;
  /** "6 results, latest 5.7 %, down 0.3 since March 2026, within your range". `band` is null when no range is set. */
  trendSummary: (count: number, latest: string, movement: string, band: string | null) => string;
  /** "5.7 %, 3 Mar 2026, within your range". `band` is null when no range is set. */
  pointSpoken: (value: string, date: string, band: string | null) => string;

  // Labels for stored kinds
  spanLabels: Readonly<Record<Span, string>>;
  /** Full sentence, spoken: "Above your range". The range is the user's own, so the wording stays neutral. */
  bandLabels: Readonly<Record<Band, string>>;
  /** The same sentence in the middle of a longer sentence ("within your range"). No entry for "no range". */
  bandInline: Readonly<Record<Exclude<Band, 'noRange'>, string>>;
  /** The short chip text. */
  bandShort: Readonly<Record<Band, string>>;
  medStates: Readonly<Record<MedState, string>>;
  /** Lower-case state words for the spoken medication row. */
  medStateSpoken: Readonly<Record<MedState, string>>;
  eventLabels: Readonly<Record<EventKind, string>>;
  statusSpoken: (text: string) => string;

  // Result form
  addTestFirst: string;
  checkValue: string;
  slipTenfoldUp: string;
  slipTenfoldDown: string;
  savedLine: (name: string) => string;
  /** Spoken after a save: "HbA1c 5.7 % saved for 3 Mar 2026". `head` is name, value and unit; `day` may be empty. */
  savedAnnouncement: (head: string, day: string) => string;
  deleteResultTitle: string;
  deleteResultMessage: string;
  saveResultSpoken: string;
  saveNext: string;
  saveNextSpoken: string;
  valueLabel: (decimals: number) => string;
  lastValue: (value: string, unit: string, date: string) => string;
  unitHelpResult: string;
  lab: string;
  note: string;
  deleteResult: string;
  deleteResultSpoken: string;

  // Test form, first run and shared test fields
  saveTestSpoken: string;
  relabelTitle: string;
  relabelMessage: (count: number, from: string, to: string) => string;
  relabel: string;
  keepAsTyped: string;
  deleteTestTitle: string;
  deleteTestMessage: (name: string, count: number) => string;
  lowFromReport: string;
  highFromReport: string;
  rangeHelp: string;
  deleteTest: string;
  deleteTestSpoken: string;
  addResultsNext: string;
  testName: string;
  testNamePlaceholder: string;
  testNameHelp: string;
  starterNames: string;
  unitPlaceholder: string;
  unitHelpTest: string;
  commonUnits: string;
  decimals: string;
  decimalsLockedHelp: string;
  decimalsHelp: string;
  addFirstTest: string;
  valuesStayOnDevice: string;
  addThisTestSpoken: string;
  skip: string;
  skipSpoken: string;

  // Medications
  noMedicationsYet: string;
  markersHint: string;
  medicationRowHint: string;
  sinceDate: (date: string) => string;
  dateRange: (from: string, to: string) => string;
  medicationSpoken: (name: string, detail: string, state: string, span: string) => string;
  name: string;
  startingDose: string;
  dose: string;
  doseUnit: string;
  commonDoseUnits: string;
  /** Quick picks under the dose unit field. They are free text once chosen. */
  doseUnits: readonly string[];
  schedule: string;
  schedulePlaceholder: string;
  startDate: string;
  hasEndDate: string;
  endDate: string;
  saveMedicationSpoken: string;
  datedChanges: string;
  changeDoseSpoken: string;
  resumeFirst: string;
  resume: string;
  resumeSpoken: string;
  stop: string;
  stopSpoken: string;
  edit: string;
  editMedicationSpoken: string;
  deleteMedicationSpoken: string;
  currentDoseSet: (date: string) => string;
  resumeTitle: string;
  resumeMessage: string;
  deleteMedicationTitle: string;
  deleteMedicationMessage: (name: string) => string;
  dateOfChange: string;
  newDose: (unit: string) => string;
  saveDoseSpoken: string;
  lastDay: string;
  stopOnDateSpoken: string;

  // People
  tapPerson: string;
  showingNow: string;
  personSpoken: (name: string, showing: boolean) => string;
  showsResultsHint: string;
  editPerson: (name: string) => string;
  firstNamesOnly: string;
  nameRequired: string;
  deletePersonTitle: string;
  deletePersonMessage: (name: string) => string;
  deleteEverythingForThemTitle: string;
  lastStepIrreversible: string;
  firstName: string;
  firstNameHelp: string;
  namePlaceholder: string;
  deletePerson: string;
  deletePersonSpoken: string;
  savePersonSpoken: string;

  // Settings and data
  peopleOnDevice: (n: number) => string;
  chart: string;
  opensOn: string;
  about: string;
  aboutText: string;
  privacy: string;
  privacySpoken: string;
  supportLabel: string;
  supportSpoken: string;
  version: (v: string) => string;
  yourData: string;
  staysOnDevice: string;
  noBackupYet: string;
  backupMade: (date: string) => string;
  backupStale: (days: number, date: string) => string;
  exportCsv: string;
  exportCsvSpoken: string;
  saveBackup: string;
  saveBackupSpoken: string;
  restoreBackup: string;
  restoreBackupSpoken: string;
  deleteAll: string;
  deleteAllSpoken: string;
  exportedResults: (n: number) => string;
  replaceAllTitle: string;
  replace: string;
  restoreMessage: (results: number, tests: number, medications: number, people: number) => string;
  restoreCancelled: string;
  backupRestored: string;
  deleteAllTitle: string;
  deleteAllMessage: string;
  deleteEverythingTitle: string;
  deleteEverythingMessage: string;
  deleteEverythingAction: string;
  nothingDeleted: string;
  allDataDeleted: string;

  // Records cannot be opened
  recordsCannotOpen: string;
  saveCopy: string;
  saveCopySpoken: string;
  opensShareSheet: string;
  reset: string;
  resetSpoken: string;
  resetTitle: string;
  resetMessage: string;
  eraseEverythingTitle: string;
  eraseEverythingAction: string;
  nothingErased: string;

  // Summary screen and share sheet
  noResultsToSummarise: string;
  onePageHolds: (max: number) => string;
  testsPicked: (picked: number, max: number) => string;
  testsToInclude: string;
  span: string;
  onePageNote: string;
  typedByUser: string;
  sharePdf: string;
  sharePdfSpoken: string;
  shareSummaryTitle: string;
  saveBackupTitle: string;
  saveRawCopyTitle: string;

  // The PDF summary
  reportDocTitle: string;
  reportTitle: (person: string) => string;
  reportSpans: Readonly<Record<Span, string>>;
  reportIntro: (span: string, date: string) => string;
  reportNoResults: string;
  reportNoMedications: string;
  reportMoreTests: (omitted: number, max: number) => string;
  reportMoreMedications: (n: number) => string;
  reportEvent: (kind: string, date: string, dose: string) => string;
  rangeBoth: (low: string, high: string, unit: string) => string;
  rangeLowOnly: (low: string, unit: string) => string;
  rangeHighOnly: (high: string, unit: string) => string;

  // Validation and storage messages
  fieldNames: Readonly<Record<FieldLabel, string>>;
  errors: ErrorMap;
}
