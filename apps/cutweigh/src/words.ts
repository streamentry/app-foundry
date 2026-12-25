import type { Refusal } from './domain/backup.ts';
import type { Fault } from './domain/book.ts';
import type { Method } from './domain/costs.ts';
import type { NudgeKind } from './domain/nudges.ts';
import type { LineKind, Unit } from './domain/types.ts';

/** Every English word on the pages, except the nudges (domain/nudgeLines.ts) and the reasons (domain/why.ts). */

/** Visible button labels: one to three words, verb first. */
export const DO = {
  start: 'New test',
  weigh: 'Weigh',
  next: 'Next',
  save: 'Save',
  close: 'Close ticket',
  reopen: 'Open again',
  costs: 'See costs',
  prices: 'Set prices',
  reuse: 'Reuse test',
  history: 'All tests',
  begin: 'Start weighing',
  sheet: 'Share sheet',
  accept: 'Yes, nudge me',
  decline: 'No thanks',
  phone: 'Phone settings',
  retry: 'Try again',
  backup: 'Make backup',
  restore: 'Open backup',
  csv: 'Export CSV',
  damaged: 'Send damaged',
  keep: 'Keep these',
  add: 'Add name',
  cancel: 'Cancel',
  today: 'Today',
} as const;

/** What a screen reader says for a symbol without words. */
export const SPOKEN = {
  settings: 'Settings',
  edit: 'Change details',
  remove: 'Delete test',
  undo: (name: string) => `Take back ${name}`,
  newName: 'New name',
  erase: 'Delete last figure',
  clear: 'Clear entry',
  clearPrice: (name: string) => `Clear price of ${name}`,
  removeLine: (name: string) => `Delete ${name}`,
  pickDay: 'Choose a day',
  point: 'Point',
  less: (what: string) => `Less: ${what}`,
  more: (what: string) => `More: ${what}`,
  empty: 'nothing typed',
  units: { kg: 'kilograms', lb: 'pounds' } satisfies Record<Unit, string>,
  per: { kg: 'per kilogram', lb: 'per pound' } satisfies Record<Unit, string>,
} as const;

export const KIND: Readonly<Record<LineKind, string>> = {
  cut: 'Cut',
  byproduct: 'By-product',
  waste: 'Waste',
};
export const KIND_MANY: Readonly<Record<LineKind, string>> = {
  cut: 'cuts',
  byproduct: 'by-products',
  waste: 'waste',
};

export const BOOK = {
  title: 'Cutweigh',
  open: 'On the block',
  items: 'Tested',
  empty: 'No piece on the block',
  emptyNote: 'Weigh what came in, then every cut that leaves it.',
  damaged: (n: number) =>
    n === 1 ? 'One test cannot be read. It is kept.' : `${n} tests cannot be read. They are kept.`,
  settingsLost: 'Your settings could not be read. Look them over in Settings.',
  yield: 'cuts',
  faulty: 'More out than in',
  tests: (n: number) => (n === 1 ? '1 test' : `${n} tests`),
} as const;

export const START = {
  title: 'New test',
  editTitle: 'Test details',
  item: 'What came in',
  itemHint: 'For example: lamb shoulder',
  weight: 'Weight in',
  cost: 'Cost',
  total: 'In total',
  each: (unit: Unit) => `Per ${unit}`,
  supplier: 'Supplier',
  optional: 'Optional',
  date: 'Day',
  note: 'Note',
  unit: 'Unit',
  known: 'Used before',
  closedWeight: 'Open the ticket again to change this weight.',
  comes: (amount: string) => `Comes to ${amount}`,
  badItem: 'Give it a name.',
  badWeight: (unit: Unit) =>
    unit === 'kg'
      ? 'A weight such as 24.6, to the gram.'
      : 'A weight such as 54.25, to the hundredth.',
  badCost: 'An amount such as 196.80. Zero is allowed.',
} as const;

export const TICKET = {
  title: 'Ticket',
  in: 'Weight in',
  left: 'Still on the block',
  balanced: 'The ticket balances',
  over: 'More out than in',
  overNote: 'One of the weights is wrong, or something went on the scale twice.',
  loss: 'Loss',
  lossNote: 'Drip, sawdust and error',
  noPrice: 'no price',
  each: (unit: Unit) => `/${unit}`,
  empty: 'Nothing weighed yet',
  yield: 'Cuts',
  soFar: 'Cuts so far',
  used: 'Cuts and by-products',
  perCut: (unit: Unit) => `Cost per ${unit} of cut`,
  perCutNote: 'Before anything is taken off for by-products',
  gone: 'This test is no longer in the book.',
  /** Asked once, on the first closed ticket. */
  ask: 'Want a nudge when a sum in this book stops adding up?',
  refused:
    'Your phone did not allow it, so there will be no nudges. You can turn them on in Settings.',
  askNote: 'At most one in three days. Each kind can be turned off in Settings.',
} as const;

export const WEIGH = {
  title: 'Weigh',
  editTitle: 'Change line',
  choose: 'Tap a name, then type the weight.',
  kind: 'What it is',
  name: 'Name',
  tooMuch: 'That is more than is left. It is written down all the same.',
  weighed: (name: string, weight: string) => `${name}, ${weight}`,
} as const;

export const PRICE = {
  title: 'Shelf price',
  of: (at: number, all: number) => `${at} of ${all}`,
  breakEven: (amount: string) => `Break-even ${amount}`,
} as const;

export const COSTS = {
  title: 'Costs',
  method: { weight: 'By weight', value: 'By value' } satisfies Record<Method, string>,
  methodNote: {
    weight: 'By-products are taken off the cost. Every cut then costs the same.',
    value: 'Each part carries the cost in step with what it sells for, so all share one margin.',
  } satisfies Record<Method, string>,
  perCut: (unit: Unit) => `A ${unit} of cut costs`,
  margin: 'Margin on everything',
  loses: 'Sells for less than it cost',
  breakEven: 'Break-even',
  marginOf: 'Margin',
  under: 'Under break-even',
  noPrice: 'No price yet',
  credit: 'Taken off the cost',
  target: 'Margin you want',
  needs: 'Every cut has to sell at',
  up: 'All prices have to go up by',
  down: 'All prices could come down by',
  stay: 'All prices can stay as they are',
  open: (weight: string) => `So far: ${weight} is still on the block.`,
  open0: 'So far: the ticket is not closed.',
} as const;

export const REUSE = {
  title: 'New delivery',
  from: (day: string) => `Shares from the test of ${day}`,
  weight: 'New weight',
  cost: 'New cost',
  expect: 'What to expect',
  loss: 'Loss',
  wait: 'Type the new weight and cost.',
} as const;

export const ITEM = {
  title: 'Item',
  best: 'Best',
  worst: 'Worst',
  before: 'against the test before',
  first: 'first test',
  faulty: 'More out than in, so it is left out of every comparison.',
  noneSound: 'No test of this item can be compared yet.',
  suppliers: 'By supplier',
  noSupplier: 'No supplier noted',
  same: 'no change',
  tests: 'All tests',
  points: (text: string) => `${text} pts`,
} as const;

export const SETTINGS = {
  title: 'Settings',
  tests: 'New tests',
  unit: 'Weigh in',
  symbol: 'Currency sign',
  decimals: 'Cents',
  decimalsNote: 'Off for currencies without them.',
  fresh: 'A test keeps the unit and currency it was started with.',
  nudges: 'Nudges',
  early: 'They can be turned on after your first closed test.',
  kinds: {
    open: ['Open tickets', 'Weight still on the block after a day.'],
    under: ['Prices under break-even', 'By weight: a cut that sells for less than it costs.'],
    stale: ['Old numbers', 'An item nobody has tested for a while.'],
  } satisfies Record<NudgeKind, readonly [string, string]>,
  weeks: 'Old after',
  weeksValue: (n: number) => `${n} weeks`,
  hour: 'Time of day',
  usual: 'When I usually open it',
  lock: 'Item names and prices can show on the lock screen.',
  blocked: 'Your phone holds notifications back for this app.',
  lost: 'Settings could not be read, so nudges are paused. Check them and keep them.',
  safe: 'Copies',
  never: 'No backup yet',
  neverNote: 'If this phone is lost, so is the book.',
  copied: (day: string) => `Backup file made ${day}`,
  copiedNote: 'Check that you kept the file. Newer tests are only on this phone.',
  plain: 'Files are not encrypted. They hold your costs and prices.',
  data: 'Your data',
  stays: 'Tests stay on this device.',
  privacy: 'Privacy',
  support: 'Support',
  terms: 'Terms',
  noPage: 'The page could not be opened.',
  noShare: 'The share sheet could not be opened.',
  version: (v: string) => `Cutweigh ${v}`,
} as const;

export const RESTORE = {
  title: 'Replace the book?',
  body: (now: number, then: number, day: string) =>
    `${BOOK.tests(now)} on this phone will be replaced by ${BOOK.tests(then)} from ${day}, with the settings of that day. This cannot be undone.`,
  yes: 'Replace',
  done: 'Backup restored',
  refused: 'Nothing was changed',
} as const;

const DAMAGED = 'The file is damaged. Try another copy.';
export const REFUSED: Readonly<Record<Refusal, string>> = {
  'too-big': 'The file is too large to be a Cutweigh backup.',
  'not-json': 'This is not a Cutweigh backup.',
  'not-ours': 'This is not a Cutweigh backup.',
  newer: 'This backup comes from a newer Cutweigh. Update the app first.',
  'too-many': 'The file holds more tests than the app can keep.',
  settings: DAMAGED,
  twice: DAMAGED,
  shape: DAMAGED,
  name: DAMAGED,
  weight: DAMAGED,
  cost: DAMAGED,
  price: DAMAGED,
  date: DAMAGED,
};

export const NOT_SAVED = {
  title: 'Not saved',
  full: 'The phone could not write it down. Free some space and try again.',
} as const;
export const FAULTS: Readonly<Record<Fault, string>> = {
  missing: 'It is no longer in the book.',
  closed: 'The ticket is closed. Open it again to change a weight.',
  'nothing-weighed': 'Weigh at least one line before closing.',
  'too-many': 'The ticket or the book is full.',
  name: 'It needs a name, up to 60 letters.',
  weight: 'The weight is not usable.',
  cost: 'The cost is not usable.',
  price: 'The price is not usable.',
  date: 'The day is not usable.',
  shape: 'Something in it is not usable.',
};

export const CONFIRM = {
  cancel: 'Cancel',
  close: 'Close this ticket?',
  closeLeft: (weight: string, share: string) => `${weight} (${share}) goes down as loss.`,
  closeEven: 'Every gram is written down.',
  closeOver: (weight: string) =>
    `${weight} more was weighed out than came in. The ticket will say so, and it cannot be reused.`,
  remove: 'Delete this test?',
  removeBody: (item: string, lines: number) =>
    `${item} and its ${lines === 1 ? 'one line' : `${lines} lines`} will be gone. This cannot be undone.`,
  removeYes: 'Delete',
  removeLine: (name: string) => `Delete ${name}?`,
  removeLineBody: (weight: string) => `${weight} goes back on the block.`,
  leave: 'Leave without saving?',
  leaveBody: 'What you typed on this page will be lost.',
  leaveYes: 'Leave',
  stay: 'Stay',
} as const;

export const STUCK = {
  newer: ['Made by a newer Cutweigh', 'Update the app. Nothing was changed.'],
  storage: ['The book does not open', 'The phone could not read its storage. Nothing was changed.'],
} as const;

export const NUDGE_CHANNEL = 'Tickets and prices';
