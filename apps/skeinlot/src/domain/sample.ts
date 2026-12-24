import { addDays, atHour, type Day } from './days.ts';
import type { Hold, Lot, Need, Project, ProjectStatus, Shade, Stash, Yarn } from './types.ts';

/** Yarns invented for screenshots and for trying the app. No real maker or product is meant. */
const YARNS: readonly [string, string, string, Shade, number, number, string, string][] = [
  [
    'fell',
    'Fell Merino DK',
    'Bracken',
    'rust',
    225,
    100,
    'Blue bin',
    'Superwash, soft enough for a collar',
  ],
  ['harbour', 'Harbour Aran', 'Slipway', 'denim', 166, 100, 'Blue bin', ''],
  ['sock', 'Tenpin Sock', 'Quince', 'sun', 400, 100, 'Sock drawer', 'Winds itself into knots'],
  ['mist', 'Loch Mist Mohair', 'Heather', 'plum', 210, 25, 'Top shelf', ''],
  ['oat', 'Plain Tale Chunky', 'Porridge', 'oat', 80, 100, 'Top shelf', ''],
  ['pine', 'Fell Merino DK', 'Spruce', 'pine', 225, 100, 'Blue bin', ''],
  ['rose', 'Paperweight Linen', 'Dog Rose', 'rose', 270, 50, 'Sock drawer', ''],
  ['cream', 'Undyed Bluefaced', 'Natural', 'cream', 230, 100, 'Suitcase', 'From the fair'],
];
const LOTS: readonly [string, string, string, number][] = [
  ['fell-a', 'fell', '5120', 70],
  ['fell-b', 'fell', '4471', 40],
  ['fell-c', 'fell', '', 4],
  ['harbour-a', 'harbour', 'B207', 90],
  ['harbour-b', 'harbour', 'B188', 25],
  ['sock-a', 'sock', '31', 20],
  ['sock-b', 'sock', '34', 10],
  ['mist-a', 'mist', '0912', 60],
  ['oat-a', 'oat', '77', 35],
  ['oat-b', 'oat', '78', 30],
  ['pine-a', 'pine', '5033', 60],
  ['rose-a', 'rose', 'L4', 45],
  ['cream-a', 'cream', '', 80],
];
const PROJECTS: readonly [string, string, ProjectStatus, number][] = [
  ['cardigan', 'Harbour cardigan', 'making', 2],
  ['pullover', 'Bracken pullover', 'planned', 5],
  ['shawl', 'Heather shawl', 'planned', 9],
  ['blanket', 'Porridge blanket', 'planned', 12],
  ['socks', 'Quince socks', 'done', 40],
];
const NEEDS: readonly [string, string, string, number, boolean, number, string | null][] = [
  ['n-cardigan', 'cardigan', 'harbour', 80, true, 25, 'harbour-a'],
  ['n-pullover', 'pullover', 'fell', 85, true, 0, null],
  ['n-shawl', 'shawl', 'mist', 40, true, 0, null],
  ['n-blanket', 'blanket', 'oat', 80, false, 0, null],
  ['n-socks', 'socks', 'sock', 10, true, 10, 'sock-a'],
];
const HOLDS: readonly [string, string, string, number][] = [
  ['h-cardigan', 'n-cardigan', 'harbour-a', 55],
];

/** Marks every row the sample brings. Rows the owner adds have random ids, so the two can always be told apart. */
const MARK = 'sample-';
export const isSampleId = (id: string): boolean => id.startsWith(MARK);
const mark = (id: string): string => `${MARK}${id}`;

/** The same stash every day, dated from today. */
export function sampleStash(today: Day): Stash {
  const start = atHour(addDays(today, -90), 12);
  return {
    yarns: YARNS.map(([id, name, colour, shade, metres, grams, place, note], i): Yarn => ({
      id: mark(id),
      name,
      colour,
      shade,
      metresPerSkein: metres,
      gramsPerSkein: grams,
      place,
      note,
      createdAt: start + i,
    })),
    lots: LOTS.map(([id, yarnId, dyeLot, onHand], i): Lot => ({
      id: mark(id),
      yarnId: mark(yarnId),
      dyeLot,
      onHand,
      createdAt: start + i,
    })),
    projects: PROJECTS.map(([id, name, status, ago], i): Project => ({
      id: mark(id),
      name,
      status,
      touchedOn: addDays(today, -ago),
      createdAt: start + i,
    })),
    needs: NEEDS.map(([id, projectId, yarnId, amount, oneLot, used, lotUsedId]): Need => ({
      id: mark(id),
      projectId: mark(projectId),
      yarnId: mark(yarnId),
      amount,
      oneLot,
      used,
      lotUsedId: lotUsedId === null ? null : mark(lotUsedId),
    })),
    holds: HOLDS.map(([id, needId, lotId, amount]): Hold => ({
      id: mark(id),
      needId: mark(needId),
      lotId: mark(lotId),
      amount,
    })),
  };
}

export const hasSample = (stash: Stash): boolean =>
  [stash.yarns, stash.lots, stash.projects, stash.needs, stash.holds].some((rows) =>
    rows.some((r) => isSampleId(r.id)),
  );

/**
 * The stash without the sample. A made-up yarn, lot or project that something of the owner's belongs to stays, and
 * becomes the owner's: it gets an id of its own. A hold stays when its need and its lot do.
 */
export function ownPart(stash: Stash, newId: (i: number) => string): Stash {
  const needs = stash.needs.filter((n) => !isSampleId(n.id));
  const keep = new Set<string>();
  for (const n of needs)
    for (const id of [n.projectId, n.yarnId, n.lotUsedId]) if (id) keep.add(id);
  const stays = (r: { id: string }): boolean => !isSampleId(r.id) || keep.has(r.id);
  const lots = stash.lots.filter(stays);
  for (const l of lots) keep.add(l.yarnId);

  const renamed = new Map<string, string>();
  const own = (id: string): string => {
    if (!isSampleId(id)) return id;
    const known = renamed.get(id) ?? newId(renamed.size);
    renamed.set(id, known);
    return known;
  };
  const needIds = new Set(needs.map((n) => n.id));
  const lotIds = new Set(lots.map((l) => l.id));
  return {
    yarns: stash.yarns.filter(stays).map((y) => ({ ...y, id: own(y.id) })),
    lots: lots.map((l) => ({ ...l, id: own(l.id), yarnId: own(l.yarnId) })),
    projects: stash.projects.filter(stays).map((p) => ({ ...p, id: own(p.id) })),
    needs: needs.map((n) => ({
      ...n,
      projectId: own(n.projectId),
      yarnId: own(n.yarnId),
      lotUsedId: n.lotUsedId === null ? null : own(n.lotUsedId),
    })),
    holds: stash.holds
      .filter((h) => needIds.has(h.needId) && lotIds.has(h.lotId))
      .map((h) => ({ ...h, id: own(h.id), lotId: own(h.lotId) })),
  };
}
