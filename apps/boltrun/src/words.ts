import type { Refusal } from './core/backup.ts';
import type { Stage } from './core/job.ts';
import type { Hold, Run, Why } from './core/layout.ts';
import type { Kind } from './core/nudge.ts';
import type { PresetKey } from './core/presets.ts';

/**
 * Every English word on a screen. The words of the cut sheet are in `core/sheet.ts`, those of the nudges in
 * `core/lines.ts`. There is no other language yet.
 */
type Pair = readonly [title: string, body: string];
const many = (n: number, one: string, more = `${one}s`): string => `${n} ${n === 1 ? one : more}`;

export const CHANNEL_NAME = 'Worksheet nudges';

export { PART_NAMES as PART } from './core/csv.ts';
export const STAGE: Readonly<Record<Stage, string>> = {
  draft: 'Draft',
  quoted: 'Quoted',
  ordered: 'Ordered',
  cut: 'Cut',
};
export const RUN: Readonly<Record<Run, string>> = { up: 'Up the roll', railroad: 'Railroaded' };
export const PRESET: Readonly<Record<PresetKey, string>> = {
  dining: 'Dining seat',
  armchair: 'Armchair',
  wing: 'Wing chair',
  sofa2: 'Two-seat sofa',
  sofa3: 'Three-seat sofa',
  ottoman: 'Ottoman',
  headboard: 'Headboard',
  cushion: 'Box cushion',
};
export const WHY: Readonly<Record<Why, string>> = {
  wide: 'does not fit between the edges of the roll',
  centre: 'cannot have a motif in its middle on this roll',
  line: 'cannot start on a repeat line on this roll',
};
export const HOLD: Readonly<Record<Hold, string>> = {
  centre: 'Here because a motif sits in its middle.',
  line: 'Here because its top edge starts on a repeat line.',
  set: 'Here because it shows the same part of the pattern as the rest of its set.',
  free: 'Nothing in the cloth holds it here. It fits.',
};

/** Button labels: one to three words, a verb first. */
export const DO = {
  newJob: 'New job',
  emptyTable: 'Empty table',
  addPiece: 'Add piece',
  cutSheet: 'Cut sheet',
  save: 'Save',
  saveNext: 'Save, next',
  delete: 'Delete',
  sharePdf: 'Share PDF',
  shareText: 'Share text',
  shareCsv: 'Share CSV',
  markQuoted: 'Mark quoted',
  backUp: 'Back up',
  restore: 'Restore',
  sendDamaged: 'Send copy',
  forget: 'Forget it',
  tryAgain: 'Try again',
  yes: 'Yes, nudge me',
  no: 'No, thanks',
  openSettings: 'Phone settings',
  keepSettings: 'Keep these',
  replace: 'Replace',
  wake: 'Wake them',
  allMeasured: 'All measured',
} as const;

export const ASK = {
  cancel: 'Cancel',
  leave: 'Leave',
  unsaved: ['Leave without saving?', 'What you changed on this page is lost.'] as Pair,
  deleteJob: (name: string): Pair => [
    `Delete “${name}”?`,
    'Its pieces and its layout go with it. This cannot be undone.',
  ],
  deletePiece: (name: string): Pair => [`Delete “${name}”?`, 'It comes off this worksheet.'],
  deleteFabric: (name: string): Pair => [
    `Forget “${name}”?`,
    'Jobs that use this cloth keep their own copy of it.',
  ],
  replaceFabric: (name: string): Pair => [
    `Replace “${name}” on the shelf?`,
    'There is a cloth of this name already. The one of this job would take its place.',
  ],
  restore: (mine: number, theirs: number, day: string): Pair => [
    'Replace everything?',
    `${many(mine, 'job')} on this phone would be replaced by ${many(theirs, 'job')} from ${day}, saved cloth and settings included. This cannot be undone.`,
  ],
  forget: [
    'Forget what cannot be read?',
    'Send yourself a copy first if you may want it looked at. This cannot be undone.',
  ] as Pair,
  measured: [
    'All sizes measured?',
    'This takes the “typical” tag off every piece of the job.',
  ] as Pair,
};

export const TELL = {
  full: ['Not saved', 'The phone would not store it. Free some space and try again.'] as Pair,
  refused: ['Not saved', 'Something on this page is outside what a job can hold.'] as Pair,
  tooManyJobs: [
    'No room for another job',
    'The book holds 300. Delete one you no longer need.',
  ] as Pair,
  tooManyFabrics: [
    'No room for more cloth',
    'The shelf holds 200. Delete one you no longer use.',
  ] as Pair,
  notShared: ['Nothing was shared', 'The phone did not open its share sheet. Try again.'] as Pair,
  noPage: ['The page did not open', 'Check the connection and try again.'] as Pair,
  restored: ['Restored', 'The jobs from the backup are here.'] as Pair,
  notRestored: 'Nothing was changed',
  refusal: {
    'too-big': 'That file is far too large to be a Boltrun backup.',
    'not-json': 'That file is not a Boltrun backup.',
    'not-ours': 'That file is not a Boltrun backup.',
    newer: 'That backup was made by a newer Boltrun. Update the app, then try again.',
    damaged: 'That backup is damaged, so none of it was used.',
  } as Readonly<Record<Refusal, string>>,
  copyOf: (name: string, most: number): string => `${name.slice(0, most - 5).trimEnd()} copy`,
};

export const JOBS = {
  title: 'Boltrun',
  open: 'Open',
  cut: 'Cut',
  which: 'Which jobs',
  empty: ['Nothing on the table', 'A list of pieces is all it takes.'] as Pair,
  noneCut: ['No job cut yet', 'Jobs marked as cut are kept here.'] as Pair,
  noLength: 'No layout yet',
  typical: (n: number): string => `${many(n, 'typical size')}`,
  settings: 'Settings',
  unread: (n: number): string => `${many(n, 'entry', 'entries')} could not be read. See Settings.`,
};
export const NEW = {
  title: 'New job',
  name: 'Name of the job',
  hint: 'Reading chair',
  start: 'Start from',
  typical: 'Typical sizes to measure against, not yardage to trust.',
  pieces: (n: number): string => many(n, 'piece'),
};
export const WORKSHEET = {
  title: 'Worksheet',
  gone: ['This job is not here any more', 'It may have been deleted.'] as Pair,
  order: 'To order',
  nothing: ['No pieces yet', 'Add the first one and the roll appears.'] as Pair,
  stuck: 'Cannot be laid like this',
  stuckHelp: 'Change the piece, the cloth, or the run.',
  openRoll: 'Open the roll',
  runs: 'Run of the pieces',
  saves: (length: string): string => `Saves ${length}`,
  noFit: 'Does not fit',
  short: (ordered: string, length: string): string =>
    `You ordered ${ordered}. The job now needs ${length} more.`,
  typical: (n: number): string => `${many(n, 'size')} typical, not measured`,
  typicalTag: 'Typical',
  pieces: 'Pieces',
  fullTable: 'The table is full: 60 lines or 150 pieces.',
  cloth: 'Cloth',
  noName: 'Unnamed cloth',
  wide: (w: string): string => `${w} wide`,
  repeat: (v: string, h: string): string => `repeat ${v} along, ${h} across`,
  noRepeat: 'no repeat',
  oneWay: 'one way',
  extras: 'Welt and allowances',
  welt: (length: string, bias: boolean): string => `${length} ${bias ? 'bias' : 'straight'} welt`,
  noWelt: 'no welt',
  seam: (s: string): string => `${s} seam`,
  waste: (n: number): string => `${n}% waste`,
  spare: 'one spare repeat',
  stage: 'Stage',
  since: (stage: string, day: string): string => `${stage} since ${day}`,
  nudgeAsk: ['A nudge if this one goes quiet?', 'Now and then, never two days running.'] as Pair,
  rename: 'Name',
  note: 'Note',
  noteHint: 'Goes on the PDF',
  duplicate: 'Duplicate job',
  edit: 'Job details',
  ruler: 'Measured in',
};
export const PIECE = {
  add: 'New piece',
  edit: 'Piece',
  name: 'Name',
  part: 'Part of the furniture',
  width: 'Width',
  height: 'Height',
  finished: 'Finished size. Seams are added for you.',
  quantity: 'How many',
  fewer: 'One fewer',
  more: 'One more',
  centre: ['Motif in the middle', 'A motif is centered on the piece'] as Pair,
  match: ['Matched set', 'All copies show the same part of the pattern'] as Pair,
  turn: ['May be turned', 'Sideways, if that saves cloth'] as Pair,
  turnNot: 'Needs cloth that can be railroaded and has no direction',
  noMotif: 'This cloth has no repeat',
  need: 'It needs a width and a height.',
  tooBig: 'Longer than 10 meters (393 in) cannot be laid.',
  tooMany: (left: number): string => `${left} more fit on this table.`,
};
export const CLOTH = {
  title: 'Cloth',
  name: 'Name',
  hint: 'Fern print, green',
  shelf: 'From the shelf',
  keep: ['Keep on the shelf', 'For the next job, under this name'] as Pair,
  width: 'Usable width',
  repeatV: 'Repeat along the roll',
  repeatH: 'Repeat across the roll',
  motif: 'Left edge to a motif',
  middle: 'Middle of the roll',
  none: 'None',
  halfDrop: ['Half drop', 'Every second column sits half a repeat lower'] as Pair,
  oneWay: ['One way', 'Nap or a print with a top. Nothing is turned alone'] as Pair,
  railroad: ['Can be railroaded', 'The job may run sideways on the roll'] as Pair,
  price: 'Price',
  yard: 'a yard',
  metre: 'a meter',
  badPrice: 'Digits and one decimal point, below 100,000.',
  badWidth: 'Between 12 in (30 cm) and 196 in (5 m).',
  badRepeat: 'Between 3/8 in (1 cm) and 118 in (3 m), or none.',
  badMotif: 'A motif has to sit on the roll.',
  picture: 'The repeat on this roll',
};
export const EXTRAS = {
  title: 'Welt and allowances',
  welt: 'Welt',
  total: 'Total length',
  strip: 'Strip width',
  grain: 'Cut of the welt',
  bias: 'Bias',
  straight: 'Straight',
  inYards: (length: string): string => `That is ${length}`,
  allowances: 'Allowances',
  seam: 'Seam, every edge',
  waste: 'Extra for waste',
  less: 'Less waste',
  more: 'More waste',
  spare: ['One spare repeat', 'Rolls rarely start on a repeat line'] as Pair,
  badStrip: 'Between 3/8 in (1 cm) and 7 3/4 in (20 cm).',
  badSeam: 'At most 3 7/8 in (10 cm).',
  badWelt: 'At most 500 meters (546 yards).',
};
export const PAD = {
  back: 'Take back',
  point: 'Point',
  sixteenth: 'Plus a sixteenth',
  clear: 'None',
};
export const ROLL = {
  title: 'Roll',
  drawing: 'Drawing',
  list: 'List',
  view: 'Show as',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit the width',
  touch: 'Touch a piece to see why it lies there.',
  hidden: 'The repeat is too small to draw all of it.',
  at: (start: string, left: string): string =>
    `${start} from the cut end, ${left} from the left edge`,
  welt: 'Welt',
  strips: (n: number, bias: boolean): string => many(n, bias ? 'bias strip' : 'straight strip'),
  free: (n: number): string => `${n}% of the cloth stays free`,
  motif: 'Motif',
  repeat: 'Repeat line',
};
export const SHEET = {
  title: 'Cut sheet',
  order: 'Cutting order',
  honest: 'By rule, not proven to be the shortest. Check before you cut.',
  cost: (cost: string, price: string, per: string): string => `${cost} at ${price} ${per}`,
  number: 'Number',
};
export const SETTINGS = {
  title: 'Settings',
  book: 'Your book',
  never: 'No backup yet',
  last: (day: string): string => `Backed up ${day}`,
  backupNote: 'One file with all jobs and cloth. It is not encrypted.',
  unread: (n: number): string =>
    `${many(n, 'entry', 'entries')} could not be read and ${n === 1 ? 'is' : 'are'} left as found. Backups leave ${n === 1 ? 'it' : 'them'} out.`,
  ruler: 'New jobs in',
  inch: 'Inches, yards',
  metric: 'Centimeters',
  currency: 'Currency for prices',
  nudges: 'Nudges',
  kinds: {
    order: ['Quoted, not ordered', 'After four days'],
    cut: ['Ordered, not cut', 'After ten days'],
    measure: ['Typical sizes left', 'After three quiet days'],
  } as Readonly<Record<Kind, Pair>>,
  usual: ['At my usual hour', 'When you tend to open the app'] as Pair,
  hour: 'Hour of the day',
  earlier: 'Earlier',
  later: 'Later',
  nudgeNote: 'At most every three days. The name of the job shows on the lock screen.',
  blocked: 'The phone does not let Boltrun send notifications.',
  stopped: 'Nudges have stopped, because four in a row went by.',
  lost: 'Saved settings could not be read. Nudges wait until you keep these.',
  data: 'Your data',
  stays: 'Jobs stay on this phone. There is no account and there are no ads.',
  about: 'About',
  honest:
    'Layouts are worked out by rule. They are not proven to be the shortest, and no pattern is carried on across seams.',
  privacy: 'Privacy',
  support: 'Help',
  terms: 'Terms',
  version: (v: string): string => `Boltrun ${v}`,
};
export const STUCK = {
  storage: [
    'The book will not open',
    'Nothing was changed. Close other apps or restart the phone.',
  ] as Pair,
  newer: [
    'This book is from a newer Boltrun',
    'Nothing was changed. Update the app to open it.',
  ] as Pair,
};
