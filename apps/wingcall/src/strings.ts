import { clock, length, roughly } from './domain/clock.ts';
import type { BackupFlaw } from './domain/backup.ts';
import type { Suggestion } from './domain/arrange.ts';
import type { Check } from './domain/checks.ts';
import type { NudgeKind } from './domain/nudgeLines.ts';
import type { ClockStyle } from './domain/settings.ts';
import type { Change, Verdict } from './domain/timeline.ts';
import type { House, Rules } from './domain/types.ts';
import { setupName } from './domain/words.ts';

/** Every English word on the screens that is not a name from `domain/words.ts` or a nudge from `domain/nudgeLines.ts`. */

const many = (n: number, one: string, more = `${one}s`): string => `${n} ${n === 1 ? one : more}`;
export const actCount = (n: number): string => many(n, 'act');

/** Labels on buttons: one to three words, the verb first. */
export const DO = {
  addAct: 'Add act',
  addBreak: 'Add break',
  addRecital: 'Add recital',
  addSetup: 'Add setup',
  apply: 'Apply order',
  cancel: 'Cancel',
  clearDamaged: 'Delete copies',
  clearRun: 'Clear times',
  copy: 'Copy recital',
  delete: 'Delete',
  done: 'Done',
  endRun: 'End here',
  finish: 'Finish',
  keep: 'Keep order',
  keepSettings: 'Keep these',
  later: 'Move later',
  leave: 'Leave',
  moveDown: 'Move down',
  moveUp: 'Move up',
  no: 'No thanks',
  openPhone: 'Phone settings',
  openReport: 'Open report',
  programme: 'Programme',
  resume: 'Resume run',
  startOver: 'Start over',
  saved: 'It is safe',
  notYet: 'Not yet',
  openSample: 'Open sample',
  papers: 'Papers',
  privacy: 'Privacy',
  restore: 'Restore backup',
  run: 'Run',
  save: 'Save',
  saveBackup: 'Save backup',
  sendDamaged: 'Send copies',
  shareReport: 'Share table',
  skip: 'Skip act',
  start: 'Start',
  stay: 'Stay',
  suggest: 'Suggest',
  support: 'Support',
  terms: 'Terms',
  tryAgain: 'Try again',
  yes: 'Yes, remind me',
} as const;

export const NOT_SAVED = {
  title: 'Not saved',
  full: 'The phone could not store this. Free some space, then do it once more. Nothing was changed.',
  refused: 'This does not fit in the book. Nothing was changed.',
  many: 'The book holds 60 recitals. Delete an old one first.',
};
export const LEAVE = { title: 'Leave without saving?', body: 'What you changed here is lost.' };

export const TITLES = {
  home: 'Recitals',
  programme: 'Programme',
  newRecital: 'New recital',
  recital: 'Recital',
  newAct: 'New act',
  act: 'Act',
  newBreak: 'New break',
  break: 'Break',
  suggest: 'Suggested order',
  run: 'Run',
  papers: 'Papers',
  report: 'Report',
  stage: 'Stage',
  settings: 'Settings',
};

export const HOME = {
  emptyTitle: 'No recital yet',
  emptyBody: 'Add yours, or look around in a made-up one.',
  settings: 'Settings',
  later: 'After that',
  past: 'Past',
  sample: 'Sample, made-up names',
  running: 'On now',
  noActs: 'No acts yet',
  ran: 'Report ready',
  gone: 'This is not in the book any more.',
};

export const RECITAL = {
  name: 'Name',
  namePlaceholder: 'Winter recital',
  date: 'Date',
  start: 'Starts',
  target: 'Out of the hall by',
  targetOn: 'End time to aim for',
  targetOdd: 'That is more than twelve hours after the start, or the same time.',
  venue: 'Where, and what to remember',
  venuePlaceholder: 'Town hall, key from the office',
  nameMissing: 'Give it a name first.',
  deleteTitle: 'Delete this recital?',
  deleteBody: 'Its acts, times and report go with it. This cannot be undone.',
};

export const PROGRAMME = {
  emptyTitle: 'An empty stage',
  emptyBody: 'Add the first act and the clock starts counting.',
  undo: 'Undo last change',
  edit: 'Edit recital',
  stage: 'Stage changes',
  locked: 'Locked: this recital has been run. Clear its times to change the order.',
  lockedNow: 'Locked while the recital runs.',
  clearTitle: 'Clear the recorded times?',
  clearBody: 'The programme stays and can be changed again. The report is deleted.',
  noChecks: 'Nothing stands out',
  grip: 'Hold and drag to move',
  pinned: 'Pinned',
  reaches: 'to',
  guess: 'guess',
  nudgeAsk:
    'Shall I mention it when lengths are missing or the end runs late? Student names are never shown.',
};

export const ACT = {
  who: 'Who plays',
  whoPlaceholder: 'Ada, Ben',
  whoHint: 'Several names: a comma between them.',
  whoMissing: 'Somebody has to be on stage. Add a name or a piece.',
  whoLong: 'One of the names is longer than 60 letters.',
  whoMany: 'An act holds 40 names. Write the group as one name.',
  accompanist: 'Accompanist',
  accompanistPlaceholder: 'If somebody plays along',
  piece: 'Piece',
  piecePlaceholder: 'Sonatina in C',
  composer: 'Composer',
  composerPlaceholder: 'Clementi',
  length: 'Length',
  unknown: 'Not timed yet',
  unknownNote: 'Counted at a guess until you know.',
  minutes: 'Minutes',
  seconds: 'Seconds',
  setup: 'On stage',
  needs: 'Bring out',
  more: 'More',
  change: 'Own change time before',
  changeNote: 'Instead of the time from the Stage table.',
  level: 'Level for ordering',
  levelNote: 'Your own scale, 1 to 12.',
  pinned: 'Pin to this place',
  pinnedNote: 'A suggested order leaves it here.',
  deleteTitle: 'Take this out?',
  deleteBody: 'Undo on the programme brings it back.',
  full: 'A programme holds 120 entries. Take one out first.',
  breakTitle: 'Printed as',
  hides: 'The stage can be set during this.',
  hidesNot: 'People stand on stage, so the change comes after.',
};

export const SUGGEST = {
  none: 'This order already fits',
  noneBody: 'No order found with fewer clashes or shorter changes. Pinned acts were left alone.',
  before: 'Now',
  after: 'Suggested',
  why: 'Why',
  order: 'New order',
  thinking: 'Trying orders',
};

export const RUN = {
  now: 'Now',
  next: 'Next',
  wings: 'In the wings',
  nobody: 'Nobody has to wait',
  lastNext: 'Nobody after the next act',
  closed: 'Ended before the last act',
  ready: 'Ready when you are',
  between: 'Changing the stage',
  onStage: 'On stage',
  due: 'due',
  left: 'left',
  over: 'over its length',
  rest: 'Still to come',
  doneTitle: 'That was the last one',
  undo: 'Undo last tap',
  rehearsal: 'Rehearsal: measured from your first tap',
  rehearsalAhead: 'Not the time on the programme: a run now counts as a rehearsal.',
  staleTitle: 'Still running?',
  staleBody: 'Nobody has tapped for hours. End it, and what was not timed stays blank.',
  endTitle: 'End the recital here?',
  endBody: 'Acts that were not played stay blank in the report.',
  awake: 'The screen stays on while this page is open.',
};

export const PAPERS = {
  programme: ['Programme', 'For the audience: order, names and pieces. No times.'],
  callSheet: ['Call sheet', 'For backstage: times, setups, changes, who waits.'],
  text: ['Programme text', 'For a message or an email.'],
  callText: ['Call times text', 'For the helpers’ group chat.'],
  csv: ['Table', 'Every column, as CSV for a spreadsheet.'],
  names: 'These papers contain student names. They go only where you send them.',
  failed: [
    'Not shared',
    'The phone could not make or share this paper. The programme is unchanged.',
  ],
  sharePdf: 'Share PDF',
  shareText: 'Share text',
  shareTable: 'Share table',
} as const;

export const REPORT = {
  none: 'Nothing was timed',
  noneBody: 'Run the recital and the times appear here.',
  onTime: 'Ended on time',
  open: 'Ended before the last act',
  unknown: 'The end was not timed',
  breaks: 'Breaks',
  acts: 'Playing',
  gaps: 'Between acts',
  planned: 'planned',
  actual: 'actual',
  longest: 'Took their time',
  all: 'Act by act',
  skipped: 'Skipped',
  untimed: 'Not timed',
  start: 'Start',
};

export const STAGE = {
  setups: 'Setups',
  setupsNote: 'What stands on stage.',
  newSetup: 'New setup',
  newPlaceholder: 'Harp',
  taken: 'There is one with that name, or the list is full.',
  changes: 'Change times',
  changesNote: 'Counted both ways. These are starting guesses: time yours once.',
  from: 'From',
  usual: 'usual',
  reset: 'Back to usual',
  rules: 'Timing',
  inUse: 'In use',
  deleteTitle: 'Delete this setup?',
  deleteBody: 'Its change times go with it.',
};
export const RULE_WORDS: Readonly<Record<keyof Rules, readonly [string, string]>> = {
  walkOn: ['Same setup', 'Applause, off, on, bow.'],
  change: ['Any other change', 'For pairs without a time of their own.'],
  guess: ['Acts not timed yet', 'What they are counted at.'],
  rest: ['Rest between appearances', 'Less than this is pointed out.'],
  intervalAfter: ['Interval after', 'A longer programme is asked for one.'],
  callAhead: ['Call to the wings', 'How early somebody should wait.'],
};

export const SETTINGS = {
  safe: 'Keeping it safe',
  never: 'No backup yet',
  neverNote: 'The book is on this phone only.',
  copied: (day: string) => `Backup from ${day}`,
  copiedNote: 'Make another after bigger changes. The file is not encrypted and holds every name.',
  arrivedTitle: 'Is the file in a safe place?',
  arrivedBody: 'The phone does not tell the app whether it was saved or the page was only closed.',
  restored: ['Restored', 'The book is as it was in the file.'],
  notRestored: 'Not restored',
  restoreTitle: 'Replace everything here?',
  restoreBody: (here: number, there: number, day: string) =>
    `This phone has ${many(here, 'recital')}. The file from ${day} has ${there}. What is here now is lost.`,
  replace: 'Replace',
  damaged: (n: number) =>
    `${many(n, 'entry', 'entries')} could not be read and ${n === 1 ? 'was' : 'were'} put aside.`,
  damagedTitle: 'Delete the copies?',
  damagedBody: 'They are the only trace of what could not be read.',
  nudges: 'Nudges',
  nudgesNote:
    'Shown on the lock screen with the name of the recital, never of a student. One a day at most, days apart.',
  blocked: 'The phone does not let them through.',
  lost: 'Your settings could not be read, so nudges are paused.',
  hour: 'Time of day',
  usual: 'When I usually open the app',
  earlier: 'Earlier',
  later: 'Later',
  clock: 'Clock',
  sample: 'Sample recital',
  sampleNote: 'Made-up names, to look around in.',
  small: 'Your data',
  smallNote:
    'Names, pieces and times stay on this phone. They leave it only in papers and files you share.',
  noPage: ['Page not opened', 'You find it at runlumi.app/apps/wingcall.'],
  version: (v: string) => `Wingcall ${v}`,
} as const;
export const NUDGE_WORDS: Readonly<Record<NudgeKind, readonly [string, string]>> = {
  lengths: ['Missing lengths', 'A recital is near and acts are not timed.'],
  over: ['Over time', 'A recital is near and ends past its target.'],
  after: ['The day after', 'How the times compare with the plan.'],
};
export const CLOCK_WORDS: Readonly<Record<ClockStyle, string>> = {
  phone: 'As the phone',
  '12': '4:52 pm',
  '24': '16:52',
};

export const STUCK = {
  newer: ['Made by a newer Wingcall', 'Update the app to open this book. Nothing was changed.'],
  storage: ['The book did not open', 'The phone did not let the app read it. Nothing was changed.'],
} as const;

export const START_OVER = {
  title: 'Start with an empty book?',
  body: 'The file that did not open stays on this phone. After this you can restore a backup in Settings.',
};

export const RESTORE_FLAWS: Readonly<Record<BackupFlaw, string>> = {
  'too-big': 'The file is far too big to be a Wingcall backup.',
  'not-json': 'The file is damaged or not a backup.',
  'not-ours': 'This is not a Wingcall backup.',
  newer: 'It was made by a newer Wingcall. Update the app first.',
  shape: 'Something in the file is missing or not as it should be.',
  range: 'A number or text in the file is out of bounds.',
  duplicate: 'The file contains the same entry twice.',
  reference: 'The file mentions something it does not contain.',
  'too-many': 'The file holds more than Wingcall can.',
  settings: 'The settings in the file cannot be read.',
};

export type Tone = 'late' | 'good' | 'plain';
export const endsLead = (guesses: number): string => (guesses > 0 ? 'Ends about' : 'Ends');
export function verdictWords(
  { end, over }: Verdict,
  guesses: number,
  h24: boolean,
): { readonly ends: string; readonly note: string | null; readonly tone: Tone } {
  const ends = `${endsLead(guesses)} ${clock(end, h24)}`;
  if (over === null) return { ends, note: null, tone: 'plain' };
  if (over > 0) return { ends, note: `${roughly(over * 60)} over`, tone: 'late' };
  if (over === 0) return { ends, note: 'Right on target', tone: 'good' };
  return { ends, note: `${roughly(-over * 60)} to spare`, tone: 'good' };
}

/** Rounded to the nearest minute, because nobody acts on seconds. */
const nearly = (seconds: number): string => roughly(Math.round(Math.abs(seconds) / 60) * 60);
export function driftWords(drift: number): string {
  if (Math.abs(drift) < 30) return 'On time';
  return `${nearly(drift)} ${drift > 0 ? 'behind' : 'ahead'}`;
}
/** `complete`: every act was played or skipped, also when nobody wrote down the end of the last one. */
export function endedWords(late: number | null, complete: boolean): string {
  if (late === null) return complete ? REPORT.unknown : REPORT.open;
  if (Math.abs(late) < 30) return REPORT.onTime;
  return `Ended ${nearly(late)} ${late > 0 ? 'late' : 'early'}`;
}

/** What is wrong, and what it is about. */
export function checkWords(c: Check): readonly [string, string] {
  const name = c.name ?? '';
  const gap = c.minutes === undefined || c.minutes < 1 ? 'under a minute' : `${c.minutes} min`;
  switch (c.kind) {
    case 'twice':
      return ['Listed twice', `${name}, in one act`];
    case 'straight':
      return ['Back to back', `${name} plays two acts in a row`];
    case 'accompanist':
      return ['Two jobs', `${name} accompanies and performs, ${gap} apart`];
    case 'soon':
      return ['Short rest', `${name} is on again after ${gap}`];
    case 'target':
      return ['Over time', `${gap} past the target`];
    case 'length':
      return ['Not timed', 'Counted at a guess'];
    case 'interval':
      return ['No interval', `Longer than ${gap}`];
    case 'levels':
      return ['Levels mixed', 'A lower level comes after a higher one'];
  }
}

export function changeWords(change: Change, house: House): string {
  const { from, to, why } = change;
  const own = why === 'own' ? 'Your own time' : null;
  const moves = from !== null && to !== null && from !== to;
  if (moves) {
    const what = `${setupName(house, from)} to ${setupName(house, to)}`;
    if (own) return `${what}, your time`;
    return why === 'hidden' ? `${what}, begun in the break` : what;
  }
  return own ?? 'Walk on';
}

/** 4 min 12 s, 1 min, 40 s */
export function exactly(seconds: number): string {
  const [m, s] = [Math.floor(Math.abs(seconds) / 60), Math.abs(seconds) % 60];
  return [m > 0 ? `${m} min` : '', s > 0 || m === 0 ? `${s} s` : ''].filter(Boolean).join(' ');
}

export function suggestionWords(s: Omit<Suggestion, 'items'>): {
  readonly headline: string;
  readonly reasons: readonly string[];
} {
  const { before, after, saved } = s;
  const fewer = before.clashes - after.clashes;
  return {
    headline:
      saved > 0
        ? `Saves ${exactly(saved)}`
        : saved < 0
          ? `Costs ${exactly(saved)}, fixes a clash`
          : 'Same length, fewer clashes',
    reasons: [
      after.changes === before.changes
        ? `The stage is reset ${many(after.changes, 'time')}, as before.`
        : after.changes > before.changes
          ? `Takes ${many(after.changes, 'stage change')} instead of ${before.changes}.`
          : `Acts with the same setup stand together: from ${before.changes} to ${after.changes} stage changes.`,
      ...(fewer > 0
        ? [`Keeps repeat performers apart: ${many(fewer, 'clash', 'clashes')} fewer.`]
        : []),
      ...(after.clashes > 0
        ? [`${many(after.clashes, 'clash', 'clashes')} could not be avoided this way.`]
        : []),
      `${actCount(s.moved)} moved. Breaks${s.pinned > 0 ? ` and ${s.pinned} pinned` : ''} stay in place.`,
    ],
  };
}

export const untilWords = (days: number): string =>
  days === 0
    ? 'Today'
    : days === 1
      ? 'Tomorrow'
      : days > 0
        ? `In ${days} days`
        : `${-days} days ago`;

/** For a screen reader: "3 minutes 5 seconds". */
export const spokenLength = (seconds: number): string => {
  const [m, s] = [Math.floor(seconds / 60), seconds % 60];
  return [m > 0 ? many(m, 'minute') : '', s > 0 || m === 0 ? many(s, 'second') : '']
    .filter(Boolean)
    .join(' ');
};
export const shortLength = length;
