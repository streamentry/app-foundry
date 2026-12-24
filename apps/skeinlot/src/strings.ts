/**
 * Every English word on the screens. Nudge lines are in `domain/nudgeLines.ts`; the usage statistics switch brings its
 * own text. `tests/words.test.mjs` keeps the button labels short.
 */
import type { BackupFault } from './domain/backup.ts';
import type { NudgeKind } from './domain/nudges.ts';
import type { LengthUnit } from './domain/settings.ts';
import type { Verdict } from './domain/shelf.ts';
import {
  formatSkeins,
  shoppingList,
  type Fault,
  type LotOffer,
  type Plan,
  type ShoppingLine,
} from './domain/stash.ts';
import type { Need, ProjectStatus, Shade, Stash, Tenths } from './domain/types.ts';

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
export const skeins = (t: Tenths): string => `${formatSkeins(t)} ${t === 10 ? 'skein' : 'skeins'}`;
const skeinsWhole = (n: number): string => count(n, 'skein', 'skeins');

export const lotName = (dyeLot: string): string => dyeLot.trim() || 'label lost';
export const inLot = (dyeLot: string): string =>
  dyeLot.trim() === '' ? 'the unlabeled lot' : `lot ${dyeLot.trim()}`;

/** Visible button labels: one to three words, verb first. */
export const DO = {
  addYarn: 'Add yarn',
  addLot: 'Add lot',
  saveYarn: 'Save yarn',
  saveLot: 'Save lot',
  deleteLot: 'Delete lot',
  deleteYarn: 'Delete yarn',
  newProject: 'New project',
  saveProject: 'Save project',
  deleteProject: 'Delete project',
  addNeed: 'Add yarn',
  saveNeed: 'Save amount',
  removeNeed: 'Remove yarn',
  hold: 'Hold',
  holdPart: 'Hold these',
  mix: 'Mix lots',
  letGo: 'Let go',
  switchLot: 'Switch lot',
  useYarn: 'Use yarn',
  saveUse: 'Save',
  bought: 'Bought it',
  shareList: 'Share list',
  shareCsv: 'Share CSV',
  makeBackup: 'Make a backup',
  openBackup: 'Open a backup',
  shareYarns: 'Share yarn list',
  duplicate: 'Duplicate yarn',
  keepThese: 'Keep these',
  seeSettings: 'See settings',
  loadSample: 'Load sample',
  clearSample: 'Clear sample',
  allowNudges: 'Nudge me',
  noNudges: 'No thanks',
  openAgain: 'Open again',
  sendDamaged: 'Send it out',
  goEarlier: 'Go back',
  goEmpty: 'Begin empty',
  showAll: 'Show all',
  goBack: 'Go back',
} as const;

/** Spoken names of the bare symbols, and spoken forms of short labels. */
export const SPOKEN = {
  search: 'Search yarns',
  closeSearch: 'Close search',
  settings: 'Settings',
  editYarn: 'Edit yarn',
  editLot: (dyeLot: string): string => `Edit ${inLot(dyeLot)}`,
  editProject: 'Edit project',
  addNeed: 'Add another yarn to this project',
  editNeed: (yarn: string): string => `Change the amount of ${yarn}`,
  addHalf: 'Add half a skein',
  takeHalf: 'Take off half a skein',
  addTenth: 'Add a tenth of a skein',
  takeTenth: 'Take off a tenth of a skein',
  earlier: 'One hour earlier',
  later: 'One hour later',
  hold: (yarn: string): string => `Hold ${yarn} for this project`,
  holdPart: (yarn: string): string => `Hold these skeins of ${yarn} for this project`,
  letGo: (dyeLot: string): string => `Let go of the yarn from ${inLot(dyeLot)}`,
  switchLot: (dyeLot: string): string => `Switch lot: let go and hold ${inLot(dyeLot)} instead`,
  useYarn: (dyeLot: string): string => `Use yarn from ${inLot(dyeLot)}`,
  bought: (yarn: string): string => `Bought it: add ${yarn} to the shelf`,
  strip: (onHand: Tenths, held: Tenths): string =>
    held > 0 ? `${skeins(onHand)}, ${formatSkeins(held)} held` : `${skeins(onHand)}, none held`,
} as const;

export const ALERT = {
  cancel: 'Cancel',
  keep: 'Stay',
  ok: 'OK',
  notSaved: 'Not saved',
  full: 'The phone would not store it. Free up some space and try again. Nothing was changed.',
  tooMuch: 'That is more than Skeinlot can keep. Nothing was changed.',
  discard: 'Leave without saving?',
  discardBody: 'What you changed on this page will be lost.',
  leave: 'Leave',
  deleteYarn: (name: string, lots: number): [string, string] => [
    `Delete ${name}?`,
    lots === 0
      ? 'It has no lots.'
      : `Its ${count(lots, 'lot goes', 'lots go')} with it. This cannot be undone.`,
  ],
  deleteLot: (dyeLot: string, onHand: Tenths): [string, string] => [
    `Delete ${inLot(dyeLot)}?`,
    onHand === 0
      ? 'It is empty.'
      : `${skeins(onHand)} will be gone from the shelf list. This cannot be undone.`,
  ],
  deleteProject: (name: string, held: Tenths): [string, string] => [
    `Delete ${name}?`,
    held === 0
      ? 'This cannot be undone.'
      : `The ${skeins(held)} it holds will be free again. This cannot be undone.`,
  ],
  removeNeed: (yarn: string): [string, string] => [
    `Remove ${yarn} from this project?`,
    'What is held of it will be free again. What is used stays off the shelf.',
  ],
  drop: (held: Tenths): [string, string] => [
    'Drop this project?',
    held === 0
      ? 'It holds no yarn.'
      : `It still holds ${skeins(held)}. ${held === 10 ? 'That skein' : 'Those skeins'} will be free for other projects.`,
  ],
  dropYes: 'Drop',
  finish: ['Finish this project?', 'It holds no yarn.'],
  finishYes: 'Finish',
  finishHeld: (held: Tenths): [string, string] => [
    'Where did the held yarn go?',
    `This project still holds ${skeins(held)}. Yarn that was worked in leaves the shelf. Yarn that is put back is free again.`,
  ],
  workedIn: 'Worked in',
  putBack: 'Put back',
  whichLot: (yarn: string): [string, string] => ['Which lot did you get?', yarn],
  oldLot: (dyeLot: string): string => `Lot ${dyeLot}`,
  newLot: 'A new lot',
  mix: [
    'Mix dye lots?',
    'Two lots of one color can look different side by side. This need will accept any lot from now on.',
  ],
} as const;

export const FAULTS: Readonly<Record<Fault, string>> = {
  amount: 'That amount does not work. Use whole skeins or tenths, up to 9,999.',
  missing: 'It is no longer there. Go back and look again.',
  'duplicate-lot':
    'This yarn already has a lot with that label. Change the amount of that one instead.',
  'over-free': 'There is not that much free yarn.',
  'other-yarn': 'That lot belongs to a different yarn.',
  closed: 'This project is finished or dropped. Set it to planned or making first.',
  held: 'Projects hold more than that. Let go of some of it first.',
  'in-use': 'A project uses this yarn. Remove it from the project first.',
  'other-lot': 'This project is already in a different lot.',
  mixed: 'Yarn from several lots is already in this project, so it can no longer be one lot.',
  started: 'A project was begun with it. It has to stay on record until that project is closed.',
  twice: 'This project has that yarn already. Change its amount instead.',
};

export const SHELF = {
  name: 'Skeinlot',
  tabs: { shelf: 'Shelf', projects: 'Projects', buy: 'To buy' },
  everywhere: 'Everywhere',
  free: 'free',
  noneFree: 'none free',
  summary: (yarns: number, free: Tenths): string =>
    `${count(yarns, 'yarn', 'yarns')}, ${skeins(free)} free`,
  moreLots: (n: number): string => count(n, 'more lot', 'more lots'),
  noLots: 'No lots yet',
  searchHint: 'Name, color, place or dye lot',
  lots: (labels: readonly string[]): string =>
    labels.length === 0 ? '' : `lots: ${labels.join(', ')}`,
  settingsLost:
    'Your settings could not be read, so the usual ones are in use. Nudges wait until you have looked.',
  empty: ['An empty shelf', 'Start with the yarn nearest to you.'],
  noMatch: ['No yarn like that', 'Try another word or place.'],
  sample: 'Sample yarn. Clear it in Settings.',
} as const;

export const YARN = {
  title: 'Yarn',
  newTitle: 'New yarn',
  editTitle: 'Edit yarn',
  duplicateTitle: 'Same yarn, new color',
  name: 'Brand and name',
  nameMissing: 'It needs a name before it can be saved.',
  nameHint: 'As on the label',
  color: 'Color',
  shade: 'Drawn as',
  noShade: 'No shade',
  length: (unit: LengthUnit): string => `${UNIT[unit]} in one skein`,
  grams: 'Grams in one skein',
  place: 'Kept in',
  placeHint: 'Blue bin, top shelf',
  note: 'Note',
  firstLot: 'First lot',
  freeOf: (free: Tenths, onHand: Tenths): string =>
    `${free === 10 ? 'skein' : 'skeins'} free of ${skeins(onHand)}`,
  lengthOf: (n: number, unit: LengthUnit): string =>
    `${n.toLocaleString('en-US')} ${unit === 'yards' ? 'yd' : 'm'}`,
  weight: (g: number): string => `${g.toLocaleString('en-US')} g`,
  perSkein: 'a skein',
  empty: ['No lots yet', 'Add the first one with its dye lot number.'],
  badMeasure: 'Use a number above zero, or leave it empty.',
  lengthFree: (length: string): string => `${length} free`,
  freeAndHeld: (free: Tenths, held: Tenths): string =>
    held === 0 ? `${skeins(free)} free` : `${formatSkeins(free)} free, ${formatSkeins(held)} held`,
} as const;

export const UNIT: Readonly<Record<LengthUnit, string>> = { metres: 'Meters', yards: 'Yards' };

export const LOT = {
  newTitle: 'New lot',
  editTitle: 'Edit lot',
  dyeLot: 'Dye lot',
  dyeLotHint: 'As printed, 5120',
  unnamed: 'Type the lot, or turn on Label lost.',
  badAmount: 'Use whole skeins or tenths, such as 3 or 3.5.',
  weight: 'Or weigh it, in grams',
  weightNote: (g: number): string => `A full skein is ${g} g. Rounded down to a tenth.`,
  lost: 'Label lost',
  lostNote: 'It stays a lot of its own and is never offered as a match to buy.',
  onHand: 'On the shelf',
  heldNow: (t: Tenths): string => `${skeins(t)} of it held`,
} as const;

export const SHADE: Readonly<Record<Shade, string>> = {
  cream: 'Cream',
  oat: 'Oat',
  sun: 'Sun',
  rust: 'Rust',
  rose: 'Rose',
  plum: 'Plum',
  sky: 'Sky',
  denim: 'Denim',
  moss: 'Moss',
  pine: 'Pine',
  smoke: 'Smoke',
  coal: 'Coal',
};

export const STATUS: Readonly<Record<ProjectStatus, string>> = {
  planned: 'Planned',
  making: 'Making',
  done: 'Finished',
  dropped: 'Dropped',
};

export const VERDICT: Readonly<Record<Verdict, string>> = {
  empty: 'No yarn chosen',
  covered: 'All set',
  ready: 'Ready to hold',
  short: 'Short of yarn',
  closed: 'Closed',
};

export const PROJECT = {
  title: 'Project',
  see: 'See projects',
  newTitle: 'New project',
  editTitle: 'Edit project',
  name: 'Name',
  nameMissing: 'It needs a name before it can be saved.',
  nameHint: 'Blue cardigan',
  status: 'Status',
  empty: ['Nothing planned', 'Name a project and see what the shelf can do.'],
  noNeeds: ['Which yarn?', 'Add one to see if a single lot covers it.'],
  noYarns: ['No yarn on the shelf', 'Add a yarn first, then plan with it.'],
  needs: (need: Need): string =>
    need.used > 0
      ? `${skeins(need.amount)} in all, ${formatSkeins(need.used)} used`
      : `${skeins(need.amount)} in all`,
  held: (t: Tenths, dyeLot: string): string => `${skeins(t)} held from ${inLot(dyeLot)}`,
  usedOnly: (need: Need): string => `${formatSkeins(need.used)} of ${skeins(need.amount)} used`,
  nudge: 'A nudge if yarn sits here forgotten? At most one every three days.',
} as const;

export const NEED = {
  newTitle: 'Yarn for this project',
  editTitle: 'Amount',
  which: 'Which yarn',
  amount: 'The pattern asks for',
  amountMissing: 'Touch as many skeins as the pattern needs.',
  length: (unit: LengthUnit): string => `Or its length in ${unit === 'yards' ? 'yards' : 'meters'}`,
  oneLot: 'One dye lot only',
  oneLotNote: 'Turn it off for stripes and scraps.',
  free: (t: Tenths): string => `${skeins(t)} free`,
} as const;

export const USE = {
  title: 'Use yarn',
  label: 'Used now',
  question: 'How much went in?',
  from: (t: Tenths, dyeLot: string): string => `${skeins(t)} held from ${inLot(dyeLot)}`,
} as const;

export const BUY = {
  empty: ['Nothing to buy', 'Open projects can be made from the shelf, or have no yarn chosen.'],
  nobody: ['Nothing to buy yet', 'Plan a project and what is missing lands here.'],
  note: 'Yarn that covers an older project is not counted again for a newer one.',
  forProject: (name: string): string => `For ${name}`,
  heading: 'Yarn to buy',
  /** The big line and the small one under it. */
  line(l: ShoppingLine, need: Need): [string, string | null] {
    if (l.matchDyeLot !== null && l.buySameLot !== null)
      return [
        `${skeinsWhole(l.buySameLot)} of lot ${l.matchDyeLot}`,
        need.used > 0 ? 'It was begun in this lot.' : `or ${l.buyNewLot} from one new lot`,
      ];
    if (!need.oneLot) return [skeinsWhole(l.buyNewLot), 'any lot'];
    return [skeinsWhole(l.buyNewLot), l.buyNewLot === 1 ? null : 'all from one lot'];
  },
} as const;

/** The list as a message to yourself, or to whoever is going to the shop. */
export function shoppingText(stash: Stash): string {
  const items = shoppingList(stash).flatMap((line) => {
    const need = stash.needs.find((n) => n.id === line.needId);
    const yarn = stash.yarns.find((y) => y.id === line.yarnId);
    const project = stash.projects.find((p) => p.id === line.projectId);
    if (!need || !yarn || !project) return [];
    const name = [yarn.name, yarn.colour].filter((t) => t.trim() !== '').join(', ');
    const what = BUY.line(line, need)
      .filter((t) => t !== null)
      .join(', ');
    return [`${name}\n${what}\n${BUY.forProject(project.name)}`];
  });
  return [BUY.heading, ...items].join('\n\n');
}

export const SETTINGS = {
  title: 'Settings',
  unit: 'Lengths',
  nudges: 'Nudges',
  nudgesNote:
    'At most one every three days, between 8:00 and 21:00. They name the yarn and project on your lock screen.',
  kinds: {
    short: ['Short of yarn', 'A project has been waiting for a week'],
    held: ['Held and forgotten', 'Untouched for a month'],
    oddment: ['Oddments', 'Less than one skein left'],
  } satisfies Record<NudgeKind, [string, string]>,
  hour: 'Time of day',
  usual: 'When I usually open the app',
  openPhone: 'Phone settings',
  blocked:
    'Your phone does not let Skeinlot send these. You can change that in the phone settings.',
  waiting:
    'These are the usual settings, because yours could not be read. Nothing is sent until you keep or change them.',
  safe: 'Keeping it safe',
  neverCopied: 'No backup yet',
  neverCopiedNote: 'The only copy of your stash is on this phone.',
  copied: (day: string): string => `Last backup: ${day}`,
  copiedNote: 'Anything you changed since then is on this phone only.',
  fileNote: 'A backup is a plain file with your notes in it. Mind where you send it.',
  elsewhere: 'Coming from another phone, or going back?',
  spreadsheet:
    'For a spreadsheet: yarns, lots, amounts and places. Projects and notes are not in it.',
  sample: 'Sample yarn',
  sampleNote:
    'Eight made-up yarns to look around with. They can only be loaded onto an empty shelf.',
  sampleOn: 'Made-up yarn is on your shelf. Clearing it leaves everything you added yourself.',
  loadAsk: [
    'Load the sample?',
    'Eight made-up yarns and five projects appear. No nudges are sent about them.',
  ],
  loadYes: 'Load',
  clearAsk: [
    'Clear the sample?',
    'Made-up yarns and projects go. What you added stays, together with the yarn or project it belongs to.',
  ],
  clearYes: 'Clear',
  privacy: 'Privacy',
  support: 'Help',
  terms: 'Terms of use',
  version: (v: string): string => `Skeinlot ${v}`,
  noPage: ['The page did not open', 'Check your connection and try again.'],
  noShare: ['Nothing was shared', 'The file could not be handed over. Try again.'],
  spoiled: 'A stash that could not be read is still on this phone.',
  restoreAsk: (
    here: { yarns: number; projects: number },
    file: { yarns: number; projects: number; day: string },
  ): [string, string] => [
    'Replace your stash?',
    `On this phone: ${count(here.yarns, 'yarn', 'yarns')} and ${count(here.projects, 'project', 'projects')}. In the backup of ${file.day}: ${count(file.yarns, 'yarn', 'yarns')} and ${count(file.projects, 'project', 'projects')}. The backup and its settings replace what is here. This cannot be undone.`,
  ],
  restoreYes: 'Replace',
  restored: ['Your stash is back', 'Yarns, projects and settings are as they were in the backup.'],
  notRestored: 'The backup was not used',
} as const;

const DAMAGED = 'The file is damaged or was changed. Your stash is as it was.';
export const RESTORE_FAULTS: Readonly<Record<BackupFault, string>> = {
  'too-big': 'That file is far too big for a stash. Your stash is as it was.',
  'not-json': 'That is not a Skeinlot backup, or it was cut off. Your stash is as it was.',
  'not-ours': 'That file was not made by Skeinlot. Your stash is as it was.',
  newer: 'A newer version of Skeinlot made this backup. Update the app first.',
  settings: DAMAGED,
  shape: DAMAGED,
  'too-many': DAMAGED,
  text: DAMAGED,
  amount: DAMAGED,
  duplicate: DAMAGED,
  orphan: DAMAGED,
  'over-held': 'The file promises more yarn than it has. Your stash is as it was.',
  'mixed-up': DAMAGED,
};

/** The page for a stash that cannot be read: what is the matter, and the ways on. */
export const STUCK = {
  matter: {
    damaged: 'Your stash is here, but it does not make sense to the app any more.',
    newer: 'A newer Skeinlot wrote this stash. This one is too old to open it.',
    storage: 'The phone is not handing over the stash. It may be full, or still waking up.',
  },
  untouched: 'It has been left exactly as it was found.',
  ways: 'What you can do',
  update: ['Update Skeinlot', 'The app store has the version that can open it.'],
  again: ['Try once more', 'Restarting the phone or freeing some space can help.'],
  send: [
    'Put the damaged stash somewhere safe',
    'Somebody may be able to read it, even if the app cannot.',
  ],
  earlier: (yarns: number, projects: number): [string, string] => [
    `Go on with ${count(yarns, 'yarn', 'yarns')} and ${count(projects, 'project', 'projects')}`,
    'That is the last version that can still be read. It can be up to four changes old.',
  ],
  empty: ['Go on with an empty shelf', 'You can open a backup from Settings afterwards.'],
  aside: 'The damaged stash stays on the phone. The app will not open it again.',
  failed: ['That did not work', 'The phone did not play along. Nothing was changed.'],
} as const;

export const GONE = ['It is not here any more', 'It may have been deleted.'] as const;

// ---------- the lot check ----------

export type Answer = {
  readonly tone: 'yes' | 'short';
  /** The hero line. */
  readonly line: string;
  readonly also: readonly string[];
};

const shortBy = (open: Tenths, best: LotOffer | null): string =>
  formatSkeins(open - (best?.free ?? 0));

/** The answer to "can I make this from what I have?", in one sentence, and what to do when the answer is no. */
export function lotCheck(p: Plan, need: Need, dyeLotOf: (lotId: string) => string): Answer {
  const yes = (line: string, ...also: string[]): Answer => ({ tone: 'yes', line, also });
  switch (p.kind) {
    case 'covered': {
      if (need.used >= need.amount) return yes('All worked in');
      // Used, but not from one known lot: more than one is in it already.
      if (need.used > 0 && need.lotUsedId === null) return yes('All set, from several lots');
      const [only] = p.lotIds;
      return p.lotIds.length === 1 && only !== undefined
        ? yes(`All set in ${inLot(dyeLotOf(only))}`)
        : yes(`All set, from ${p.lotIds.length} lots`);
    }
    case 'one-lot': {
      const begun = p.open < need.amount;
      if (p.lot.dyeLot.trim() === '')
        return yes(
          begun ? 'The unlabeled lot covers the rest' : 'One lot covers it, but its label is lost',
        );
      return yes(
        begun
          ? `Lot ${p.lot.dyeLot.trim()} covers the rest`
          : `One lot covers it: ${p.lot.dyeLot.trim()}`,
      );
    }
    case 'switch': {
      const lot = p.lot.dyeLot.trim();
      return yes(
        lot === '' ? 'An unlabeled lot covers all of it' : `Lot ${lot} covers all of it`,
        'Switch to it, and what is held now is free again.',
      );
    }
    case 'mix':
      return yes(
        p.take.length === 1 ? 'Enough on the shelf' : `Enough, from ${p.take.length} lots`,
      );
    case 'short':
      return shortAnswer(p, need);
  }
}

function shortAnswer(p: Extract<Plan, { kind: 'short' }>, need: Need): Answer {
  const no = (line: string, ...also: string[]): Answer => ({ tone: 'short', line, also });
  if (!need.oneLot) return no(`Short ${skeins(p.buyNewLot * 10)}`, `Buy ${p.buyNewLot}, any lot.`);
  const loose = p.loose
    ? [`No label on ${skeins(p.loose.free)}, so no shop can match that yarn.`]
    : [];
  const mix = p.mixWouldCover ? ['There is enough if you mix lots.'] : [];
  if (p.best && p.buySameLot !== null) {
    const lot = p.best.dyeLot.trim();
    const buy =
      need.used > 0
        ? `Buy ${p.buySameLot} of ${lot}. It was begun in this lot.`
        : `Buy ${p.buySameLot} of ${lot}, or ${p.buyNewLot} from one new lot.`;
    return no(`Short ${shortBy(p.open, p.best)} in lot ${lot}`, buy, ...loose, ...mix);
  }
  if (p.best)
    return no(
      `Short ${shortBy(p.open, p.best)} in the unlabeled lot`,
      'No label, so no shop can match it.',
      ...mix,
    );
  if (need.used > 0)
    return no(`Short ${skeins(p.open)}`, 'The lot it was begun in is no longer on record.', ...mix);
  const buy = p.buyNewLot === 1 ? 'Buy 1.' : `Buy ${p.buyNewLot} from one lot.`;
  if (p.mixWouldCover)
    return no('Enough only if you mix lots', `Or: ${buy.charAt(0).toLowerCase()}${buy.slice(1)}`);
  return p.loose ? no('Not enough in one lot', ...loose, buy) : no(`Short ${skeins(p.open)}`, buy);
}
