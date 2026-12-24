import { isDay } from './dates.ts';
import { lotKey, pickNet } from './lots.ts';
import {
  OUTLET_KINDS,
  type Bed,
  type Container,
  type Crop,
  type Dispatch,
  type Farm,
  type Outlet,
  type Pick,
} from './types.ts';
import { MAX_CM, MAX_GRAMS, MIN_CM } from './weight.ts';

export const EMPTY_FARM: Farm = {
  beds: [],
  crops: [],
  containers: [],
  outlets: [],
  picks: [],
  dispatches: [],
};

export const MAX_NAME = 40;
export const MAX_COUNT = 99;
export const MAX_TARE = 50_000;
export const LIMITS = {
  beds: 300,
  crops: 300,
  containers: 40,
  outlets: 100,
  picks: 60_000,
  dispatches: 60_000,
} as const;
export const CODE = /^[A-Z0-9]{3}$/;

function need(ok: boolean, message: string): asserts ok {
  if (!ok) throw new RangeError(message);
}
const whole = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

interface Named {
  readonly id: string;
  readonly name: string;
  readonly retired: boolean;
}
function checkName<T extends Named>(list: readonly T[], item: T, what: string): void {
  need(item.id !== '', `This ${what} has no id.`);
  need(item.name.trim() !== '', `Give the ${what} a name.`);
  need(item.name.length <= MAX_NAME, `Keep the name to ${MAX_NAME} characters.`);
  need(
    !list.some((o) => o.id !== item.id && !o.retired && same(o.name, item.name)),
    `There is already a ${what} called ${item.name.trim()}.`,
  );
}
/** Adds the item, or replaces the one with its id, keeping its place in the list. */
function put<T extends Named>(
  list: readonly T[],
  item: T,
  max: number,
  what: string,
): readonly T[] {
  const clean = { ...item, name: item.name.trim() };
  if (list.some((o) => o.id === item.id)) return list.map((o) => (o.id === item.id ? clean : o));
  need(list.length < max, `That is the most ${what}s Furrowlot keeps (${max}).`);
  return [...list, clean];
}
/** Something in the records is kept and retired; anything else is removed. */
function drop<T extends Named>(list: readonly T[], id: string, used: boolean): readonly T[] {
  return used
    ? list.map((o) => (o.id === id ? { ...o, retired: true } : o))
    : list.filter((o) => o.id !== id);
}

export function saveBed(farm: Farm, bed: Bed): Farm {
  checkName(farm.beds, bed, 'bed');
  need(whole(bed.lengthCm, MIN_CM, MAX_CM), 'Give the bed a length.');
  return { ...farm, beds: put(farm.beds, bed, LIMITS.beds, 'bed') };
}
export function saveCrop(farm: Farm, crop: Crop): Farm {
  checkName(farm.crops, crop, 'crop');
  need(CODE.test(crop.code), 'The code is three letters or digits.');
  // Retired crops keep their code, so an old crate label never matches a new crop.
  need(
    !farm.crops.some((c) => c.id !== crop.id && c.code === crop.code),
    `The code ${crop.code} is already used.`,
  );
  const before = farm.crops.find((c) => c.id === crop.id);
  // The code is written on crates already in the cooler.
  need(
    !before || before.code === crop.code || !farm.picks.some((p) => p.cropId === crop.id),
    `The code stays ${before?.code ?? ''} once crates carry it.`,
  );
  return { ...farm, crops: put(farm.crops, crop, LIMITS.crops, 'crop') };
}
export function saveContainer(farm: Farm, container: Container): Farm {
  checkName(farm.containers, container, 'container');
  need(whole(container.tareG, 0, MAX_TARE), 'Give the empty weight of the container.');
  return { ...farm, containers: put(farm.containers, container, LIMITS.containers, 'container') };
}
export function saveOutlet(farm: Farm, outlet: Outlet): Farm {
  checkName(farm.outlets, outlet, 'destination');
  need(OUTLET_KINDS.includes(outlet.kind), 'Choose what kind of destination it is.');
  return { ...farm, outlets: put(farm.outlets, outlet, LIMITS.outlets, 'destination') };
}

export const bedUsed = (farm: Farm, id: string): boolean => farm.picks.some((p) => p.bedId === id);
export const cropUsed = (farm: Farm, id: string): boolean =>
  farm.picks.some((p) => p.cropId === id);
export const containerUsed = (farm: Farm, id: string): boolean =>
  farm.picks.some((p) => p.containerId === id);
export const outletUsed = (farm: Farm, id: string): boolean =>
  farm.dispatches.some((d) => d.outletId === id);

export const removeBed = (farm: Farm, id: string): Farm => ({
  ...farm,
  beds: drop(farm.beds, id, bedUsed(farm, id)),
});
export const removeCrop = (farm: Farm, id: string): Farm => ({
  ...farm,
  crops: drop(farm.crops, id, cropUsed(farm, id)),
});
export const removeContainer = (farm: Farm, id: string): Farm => ({
  ...farm,
  containers: drop(farm.containers, id, containerUsed(farm, id)),
});
export const removeOutlet = (farm: Farm, id: string): Farm => ({
  ...farm,
  outlets: drop(farm.outlets, id, outletUsed(farm, id)),
});

/** Letters and digits of a name, without accents, in capitals. */
const plain = (name: string): string =>
  name
    .normalize('NFD')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

/** A code for a new crop: the start of its name, or the nearest thing not yet taken. */
export function suggestCode(name: string, taken: readonly string[]): string {
  const letters = plain(name).padEnd(3, 'X');
  const free = (code: string): boolean => CODE.test(code) && !taken.includes(code);
  const first = letters.slice(0, 3);
  if (free(first)) return first;
  for (let i = 1; i < letters.length; i += 1) {
    for (let j = i + 1; j < letters.length; j += 1) {
      const code = `${letters[0]}${letters[i]}${letters[j]}`;
      if (free(code)) return code;
    }
  }
  for (let n = 2; n <= 99; n += 1) {
    const code = n < 10 ? `${letters.slice(0, 2)}${n}` : `${letters[0]}${n}`;
    if (free(code)) return code;
  }
  return first;
}

/** Throws unless every lot still holds at least what was sent from it. */
function checkLots(farm: Farm, keys: readonly string[]): void {
  for (const key of new Set(keys)) {
    const net = farm.picks.reduce(
      (sum, p) => (lotKey(p.cropId, p.day) === key ? sum + pickNet(p) : sum),
      0,
    );
    const sent = farm.dispatches.reduce(
      (sum, d) => (lotKey(d.cropId, d.day) === key ? sum + d.grams : sum),
      0,
    );
    need(
      sent <= net,
      sent > 0 && net === 0
        ? 'Part of this lot has already been sent. Remove that first.'
        : 'This lot has less than that left.',
    );
  }
}

function checkPick(farm: Farm, pick: Pick, before: Pick | null): void {
  need(pick.id !== '', 'This crate has no id.');
  need(isDay(pick.day), 'Choose the harvest day.');
  const crop = farm.crops.find((c) => c.id === pick.cropId);
  need(crop !== undefined && (!crop.retired || before?.cropId === crop.id), 'Choose a crop.');
  const bed = farm.beds.find((b) => b.id === pick.bedId);
  need(bed !== undefined && (!bed.retired || before?.bedId === bed.id), 'Choose a bed.');
  need(whole(pick.grossG, 1, MAX_GRAMS), 'Enter what the scale shows.');
  need(whole(pick.count, 0, MAX_COUNT) && whole(pick.tareG, 0, MAX_TARE), 'Check the containers.');
  need(
    pick.containerId === null || farm.containers.some((c) => c.id === pick.containerId),
    'Choose a container.',
  );
  need(pick.containerId !== null || pick.tareG === 0, 'Check the containers.');
  need(typeof pick.at === 'number' && Number.isFinite(pick.at) && pick.at >= 0, 'Check the time.');
  need(pickNet(pick) > 0, 'The containers weigh as much as the scale shows. Check the count.');
}

export function addPick(farm: Farm, pick: Pick): Farm {
  need(!farm.picks.some((p) => p.id === pick.id), 'This crate is already saved.');
  need(farm.picks.length < LIMITS.picks, 'The log is full. Save a backup and start a new season.');
  checkPick(farm, pick, null);
  return { ...farm, picks: [...farm.picks, pick] };
}
/** Corrects a crate. Refused if its old or new lot would hold less than was sent from it. */
export function savePick(farm: Farm, pick: Pick): Farm {
  const before = farm.picks.find((p) => p.id === pick.id);
  need(before !== undefined, 'That crate is no longer in the log.');
  checkPick(farm, pick, before);
  const next = { ...farm, picks: farm.picks.map((p) => (p.id === pick.id ? pick : p)) };
  checkLots(next, [lotKey(before.cropId, before.day), lotKey(pick.cropId, pick.day)]);
  return next;
}
export function removePick(farm: Farm, id: string): Farm {
  const before = farm.picks.find((p) => p.id === id);
  if (!before) return farm;
  const next = { ...farm, picks: farm.picks.filter((p) => p.id !== id) };
  checkLots(next, [lotKey(before.cropId, before.day)]);
  return next;
}

function checkDispatch(farm: Farm, d: Dispatch, before: Dispatch | null): void {
  need(d.id !== '', 'This entry has no id.');
  need(
    farm.picks.some((p) => p.cropId === d.cropId && p.day === d.day),
    'That lot is not in the log.',
  );
  const outlet = farm.outlets.find((o) => o.id === d.outletId);
  need(
    outlet !== undefined && (!outlet.retired || before?.outletId === outlet.id),
    'Choose where it went.',
  );
  need(whole(d.grams, 1, MAX_GRAMS), 'Enter a weight.');
  need(typeof d.at === 'number' && Number.isFinite(d.at) && d.at >= 0, 'Check the time.');
}
export function addDispatch(farm: Farm, d: Dispatch): Farm {
  need(!farm.dispatches.some((o) => o.id === d.id), 'This is already saved.');
  need(
    farm.dispatches.length < LIMITS.dispatches,
    'The log is full. Save a backup and start a new season.',
  );
  checkDispatch(farm, d, null);
  const next = { ...farm, dispatches: [...farm.dispatches, d] };
  checkLots(next, [lotKey(d.cropId, d.day)]);
  return next;
}
export function saveDispatch(farm: Farm, d: Dispatch): Farm {
  const before = farm.dispatches.find((o) => o.id === d.id);
  need(before !== undefined, 'That entry is no longer in the log.');
  checkDispatch(farm, d, before);
  const next = { ...farm, dispatches: farm.dispatches.map((o) => (o.id === d.id ? d : o)) };
  checkLots(next, [lotKey(d.cropId, d.day)]);
  return next;
}
export const removeDispatch = (farm: Farm, id: string): Farm => ({
  ...farm,
  dispatches: farm.dispatches.filter((d) => d.id !== id),
});
