import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import type { Backup } from '../domain/backup.ts';
import { addDays, dayOf } from '../domain/days.ts';
import { paperCounts, runCounts, type Paper } from '../domain/milestone.ts';
import * as run from '../domain/run.ts';
import { sampleRecital } from '../domain/sample.ts';
import type { Settings } from '../domain/settings.ts';
import { isAct, type House, type Item, type Recital } from '../domain/types.ts';
import { replan } from '../services/nudger.ts';
import { NOT_SAVED } from '../strings.ts';
import { review } from './review.ts';
import { clearAside, current, save, setPast, type Change } from './store.ts';

export const newId = (): string => randomUUID();
const STEPS = 25;

/** The one door to the storage. Says so when nothing was saved, and looks at the nudges when something was. */
function keep(change: Change): boolean {
  const outcome = save(change);
  if (outcome === 'saved') {
    replan();
    return true;
  }
  Alert.alert(NOT_SAVED.title, NOT_SAVED[outcome]);
  return false;
}
/** For what the teacher worked towards, not for every tap. */
export function cheer(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}
const find = (id: string): Recital | undefined => current().recitals.find((r) => r.id === id);

export const putRecital = (recital: Recital): boolean => keep({ recital });
export const removeRecital = (id: string): boolean => keep({ remove: id });

/** Changes the running order and remembers the one before. Null or the same list: nothing happens. */
export function changeItems(
  id: string,
  work: (items: readonly Item[]) => readonly Item[] | null,
): boolean {
  const recital = find(id);
  if (!recital || recital.run) return false;
  const items = work(recital.items);
  if (items === null || items === recital.items) return false;
  if (!keep({ recital: { ...recital, items } })) return false;
  setPast(id, [...(current().past[id] ?? []), recital.items].slice(-STEPS));
  return true;
}
export function undoItems(id: string): boolean {
  const steps = current().past[id] ?? [];
  const recital = find(id);
  const items = steps.at(-1);
  if (!recital || recital.run || !items || !keep({ recital: { ...recital, items } })) return false;
  setPast(id, steps.slice(0, -1));
  return true;
}

/** The same programme without a run, for next time. Takes what is on the page, saved or not. Returns the new id. */
export function copyRecital(from: Recital): string | null {
  const copy: Recital = {
    ...from,
    id: newId(),
    items: from.items.map((i) => ({ ...i, id: newId() })),
    run: null,
    sample: false,
  };
  return keep({ recital: copy }) ? copy.id : null;
}

export function addSample(): boolean {
  if (current().recitals.some((r) => r.sample)) return false;
  return keep({ recital: sampleRecital(addDays(dayOf(new Date()), 12)) });
}

export type RunTap = 'start' | 'finish' | 'skip' | 'later' | 'undo' | 'close';
/** Recitals whose end was already counted since the app was started. */
const counted = new Set<string>();

/**
 * The recital before and after each tap. Marks alone cannot tell that the last tap moved an act, so undo goes by these. After
 * the app was killed they are gone, and undo goes by the marks.
 */
type Step = { readonly before: Recital; readonly after: Recital };
const taps = new Map<string, readonly Step[]>();
const lastTap = (r: Recital): Step | undefined => {
  const step = taps.get(r.id)?.at(-1);
  return step?.after === r ? step : undefined;
};
export function canUndoTap(id: string): boolean {
  const recital = find(id);
  return recital !== undefined && (recital.run !== null || lastTap(recital) !== undefined);
}
const pastOf = (id: string): readonly (readonly Item[])[] => current().past[id] ?? [];

function undoTap(recital: Recital): boolean {
  const step = lastTap(recital);
  const before = step?.before ?? run.undo(recital);
  if (before === recital || !keep({ recital: before })) return false;
  if (!step) return true;
  taps.set(
    recital.id,
    (taps.get(recital.id) ?? []).slice(0, -1).map((s, i, all) =>
      // The storage now holds this very object, so the step before it still fits.
      i === all.length - 1 ? { ...s, after: before } : s,
    ),
  );
  if (before.items !== recital.items) setPast(recital.id, pastOf(recital.id).slice(0, -1));
  return true;
}

export function tapRun(id: string, tap: RunTap): boolean {
  const before = find(id);
  if (!before) return false;
  if (tap === 'undo') return undoTap(before);
  const { house } = current();
  const now = Date.now();
  const after = {
    start: () => run.start(before, house, now),
    finish: () => run.finish(before, now),
    skip: () => run.skip(before, house, now),
    later: () => run.later(before),
    close: () => run.close(before, now),
  }[tap]();
  if (after === before || !keep({ recital: after })) return false;
  taps.set(id, [...(taps.get(id) ?? []), { before, after }].slice(-STEPS));
  if (tap === 'later') setPast(id, [...pastOf(id), before.items].slice(-STEPS));
  if (runCounts(before, after) && !counted.has(id)) {
    counted.add(id);
    cheer();
    review.completed();
  }
  return true;
}
/** Throws the times away, so that the programme can be changed or run again. */
export function clearRun(id: string): boolean {
  const recital = find(id);
  return recital?.run ? keep({ recital: { ...recital, run: null } }) : false;
}
export function reportSeen(id: string): void {
  const recital = find(id);
  const { run: r } = recital ?? {};
  // Nothing is lost when this cannot be saved, so nothing is said.
  if (recital && r && !r.seen && r.endedAt !== null) {
    save({ recital: { ...recital, run: { ...r, seen: true } } });
    replan();
  }
}
export function paperShared(recital: Recital, paper: Paper): void {
  if (paperCounts(recital, paper)) review.completed();
}

export function changeHouse(work: (house: House) => House | null): boolean {
  const { house } = current();
  const next = work(house);
  if (next === null || next === house || !keep({ house: next })) return false;
  // An order that needs a deleted setup cannot be gone back to.
  const known = new Set(next.setups.map((s) => s.id));
  const fits = (items: readonly Item[]): boolean =>
    items.every((i) => !isAct(i) || known.has(i.setupId));
  for (const [id, steps] of Object.entries(current().past))
    if (!steps.every(fits)) setPast(id, steps.filter(fits));
  return true;
}
const NO_NUDGES: Settings['nudges'] = { lengths: false, over: false, after: false };
/** After settings were lost, nudges stay off until the teacher says something about them. An empty patch accepts them all. */
export function changeSettings(patch: Partial<Settings>): boolean {
  const { settings, settingsLost } = current();
  const silent = settingsLost && !patch.nudges && Object.keys(patch).length > 0;
  return keep({ settings: { ...settings, ...(silent ? { nudges: NO_NUDGES } : {}), ...patch } });
}

export const restore = (backup: Backup): boolean =>
  keep({
    book: backup.book,
    settings: backup.settings,
    copiedOn: dayOf(new Date(backup.savedAt)),
  });
export const backupMade = (): boolean => keep({ copiedOn: dayOf(new Date()) });
export const dropAside = (): boolean => clearAside();
