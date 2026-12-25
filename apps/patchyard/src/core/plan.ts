import {
  MAX_PER,
  UNITS,
  UNIT_KINDS,
  evenSizes,
  splitsEvenly,
  type Block,
  type Cell,
  type Turn,
  type UnitKind,
} from './block.ts';
import { layOut, type QuiltSize } from './layout.ts';
import { MEASURES, type System } from './measure.ts';

export const SWATCHES = [
  'indigo',
  'cream',
  'rose',
  'moss',
  'gold',
  'sky',
  'brick',
  'plum',
  'slate',
  'mint',
] as const;
export type Swatch = (typeof SWATCHES)[number];
const SWATCH_NAMES: Readonly<Record<Swatch, string>> = {
  indigo: 'Indigo',
  cream: 'Cream',
  rose: 'Rose',
  moss: 'Moss',
  gold: 'Gold',
  sky: 'Sky',
  brick: 'Brick',
  plum: 'Plum',
  slate: 'Slate',
  mint: 'Mint',
};
export const swatchName = (s: Swatch): string => SWATCH_NAMES[s];

export interface Fabric {
  /** a, b, c and so on. Never given to another fabric of the plan, because ticks belong to an id. */
  readonly id: string;
  readonly name: string;
  readonly swatch: Swatch;
}
/** An edge that is cut from one fabric; width 0 means there is none. Sash and border widths are finished, binding is cut. */
export interface Edge {
  readonly width: number;
  readonly fabric: string;
}

export interface Plan {
  readonly id: string;
  readonly name: string;
  readonly system: System;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly size: QuiltSize;
  readonly block: Block;
  readonly fabrics: readonly Fabric[];
  /** How many fabric ids this plan has ever used. */
  readonly nextFabric: number;
  readonly sash: Edge;
  readonly border: Edge;
  readonly binding: Edge;
  /** Both seams together. */
  readonly seamPair: number;
  /** Usable fabric width. */
  readonly usable: number;
  /** Cut triangle units a little large and trim them. */
  readonly oversize: boolean;
  /** Extra cloth to buy, in percent. */
  readonly spare: number;
  /** Keys of the cutting lines already cut. */
  readonly cut: readonly string[];
  /** Fabrics that were completely cut at some time, so finishing one is counted once. */
  readonly finished: readonly string[];
  readonly lastCutAt: number | null;
}

export const MAX_FABRICS = 6;
export const MAX_BLOCKS = 30;
export const MAX_NAME = 40;
export const SPARES: readonly number[] = [0, 5, 10];

const LETTERS = 26;
const FABRIC_ID = /^[a-z]{1,3}$/;
const MOST_FABRIC_IDS = LETTERS + LETTERS ** 2 + LETTERS ** 3;
/** 0 is a, 25 is z, 26 is aa, as columns are named in a spreadsheet. */
function fabricId(n: number): string {
  const last = String.fromCharCode(97 + (n % LETTERS));
  return n < LETTERS ? last : fabricId(Math.floor(n / LETTERS) - 1) + last;
}
const fabricIndex = (id: string): number =>
  [...id].reduce((n, c) => (n + 1) * LETTERS + c.charCodeAt(0) - 97, -1);

export interface Template {
  readonly id: string;
  readonly name: string;
  readonly per: number;
  readonly cells: readonly Cell[];
}
const cell = (kind: UnitKind, fabrics: readonly string[], turn: Turn = 0): Cell => ({
  kind,
  fabrics,
  turn,
});
const AB = ['a', 'b'] as const;
const RAILS = ['a', 'b', 'c'] as const;

/** Traditional constructions under their generic names. */
export const TEMPLATES: readonly Template[] = [
  {
    id: 'pinwheel',
    name: 'Pinwheel',
    per: 2,
    cells: [
      cell('triangles', AB),
      cell('triangles', AB, 1),
      cell('triangles', AB, 3),
      cell('triangles', AB, 2),
    ],
  },
  { id: 'nine', name: 'Nine-patch', per: 1, cells: [cell('nine', AB)] },
  {
    id: 'star',
    name: 'Star',
    per: 3,
    cells: [
      cell('square', ['b']),
      cell('triangles', AB),
      cell('square', ['b']),
      cell('triangles', AB, 3),
      cell('square', ['a']),
      cell('triangles', AB, 1),
      cell('square', ['b']),
      cell('triangles', AB, 2),
      cell('square', ['b']),
    ],
  },
  {
    id: 'geese',
    name: 'Geese',
    per: 2,
    cells: [cell('geese', AB), cell('geese', AB, 1), cell('geese', AB, 3), cell('geese', AB, 2)],
  },
  {
    id: 'rails',
    name: 'Rail fence',
    per: 2,
    cells: [
      cell('rails', RAILS),
      cell('rails', RAILS, 1),
      cell('rails', RAILS, 1),
      cell('rails', RAILS),
    ],
  },
  {
    id: 'four',
    name: 'Four-patch',
    per: 2,
    cells: [cell('four', AB), cell('square', ['b']), cell('square', ['b']), cell('four', AB)],
  },
  {
    id: 'plain',
    name: 'Squares',
    per: 2,
    cells: [
      cell('square', ['a']),
      cell('square', ['b']),
      cell('square', ['b']),
      cell('square', ['a']),
    ],
  },
];

interface Defaults {
  readonly size: QuiltSize;
  readonly block: number;
  readonly binding: number;
  readonly seamPair: number;
  readonly usable: number;
}
const DEFAULTS: Readonly<Record<System, Defaults>> = {
  in: {
    size: { kind: 'target', width: 960, height: 1152 },
    block: 192,
    binding: 40,
    seamPair: 8,
    usable: 672,
  },
  cm: {
    size: { kind: 'target', width: 1500, height: 1800 },
    block: 300,
    binding: 65,
    seamPair: 15,
    usable: 1060,
  },
};

/** Common finished sizes. There is no standard, so the exact numbers are always shown next to the name. */
export const QUILT_SIZES: Readonly<
  Record<
    System,
    readonly { readonly name: string; readonly width: number; readonly height: number }[]
  >
> = {
  in: [
    { name: 'Baby', width: 576, height: 768 },
    { name: 'Throw', width: 960, height: 1152 },
    { name: 'Twin', width: 1088, height: 1408 },
    { name: 'Queen', width: 1440, height: 1536 },
    { name: 'King', width: 1728, height: 1536 },
  ],
  cm: [
    { name: 'Baby', width: 900, height: 1200 },
    { name: 'Throw', width: 1500, height: 1800 },
    { name: 'Single', width: 1700, height: 2200 },
    { name: 'Double', width: 2200, height: 2400 },
    { name: 'King', width: 2700, height: 2400 },
  ],
};

const fabricOf = (id: string, swatch: Swatch): Fabric => ({
  id,
  name: SWATCH_NAMES[swatch],
  swatch,
});

export function newPlan(system: System, id: string, name: string, now: number): Plan {
  const d = DEFAULTS[system];
  const first = TEMPLATES[0]!;
  return {
    id,
    name,
    system,
    createdAt: now,
    updatedAt: now,
    size: d.size,
    block: { size: d.block, per: first.per, cells: first.cells },
    fabrics: [fabricOf('a', 'indigo'), fabricOf('b', 'cream')],
    nextFabric: 2,
    sash: { width: 0, fabric: 'a' },
    border: { width: 0, fabric: 'a' },
    binding: { width: d.binding, fabric: 'a' },
    seamPair: d.seamPair,
    usable: d.usable,
    oversize: false,
    spare: 5,
    cut: [],
    finished: [],
    lastCutAt: null,
  };
}

/** "Quilt 1", or the first number no saved plan uses. */
export function freeName(plans: readonly Pick<Plan, 'name'>[]): string {
  const taken = new Set(plans.map((p) => p.name.trim().toLowerCase()));
  let n = 1;
  while (taken.has(`quilt ${n}`)) n += 1;
  return `Quilt ${n}`;
}

export type Problem =
  { readonly kind: 'uneven'; readonly sizes: readonly number[] } | { readonly kind: 'tooMany' };

/** Why no cutting list can be made, or null. */
export function problemOf(plan: Plan): Problem | null {
  const { block, system } = plan;
  if (!splitsEvenly(block, system)) return { kind: 'uneven', sizes: evenSizes(block, system) };
  const { across, down } = layOut(plan.size, block.size, plan.sash.width, plan.border.width);
  return across > MAX_BLOCKS || down > MAX_BLOCKS ? { kind: 'tooMany' } : null;
}

export function addFabric(plan: Plan): Plan {
  if (plan.fabrics.length >= MAX_FABRICS || plan.nextFabric >= MOST_FABRIC_IDS) return plan;
  const swatch = SWATCHES.find((s) => !plan.fabrics.some((f) => f.swatch === s))!;
  return {
    ...plan,
    fabrics: [...plan.fabrics, fabricOf(fabricId(plan.nextFabric), swatch)],
    nextFabric: plan.nextFabric + 1,
  };
}

/** Its places go to the first fabric that is left. The last fabric cannot be removed. */
export function removeFabric(plan: Plan, id: string): Plan {
  const fabrics = plan.fabrics.filter((f) => f.id !== id);
  const heir = fabrics[0];
  if (!heir || fabrics.length === plan.fabrics.length) return plan;
  const pass = (f: string): string => (f === id ? heir.id : f);
  const edge = (e: Edge): Edge => ({ ...e, fabric: pass(e.fabric) });
  return {
    ...plan,
    fabrics,
    sash: edge(plan.sash),
    border: edge(plan.border),
    binding: edge(plan.binding),
    block: {
      ...plan.block,
      cells: plan.block.cells.map((c) => ({ ...c, fabrics: c.fabrics.map(pass) })),
    },
    finished: plan.finished.filter((f) => f !== id),
  };
}

/** Moves the block to the nearest size that splits evenly; unchanged when it already does. */
export function settleBlock(plan: Plan): Plan {
  if (splitsEvenly(plan.block, plan.system)) return plan;
  const away = (s: number): number => Math.abs(s - plan.block.size);
  const [size] = [...evenSizes(plan.block, plan.system)].sort((x, y) => away(x) - away(y));
  return size === undefined ? plan : { ...plan, block: { ...plan.block, size } };
}

/** Template fabrics a, b, c stand for the plan's first, second and third fabric, whatever their ids are. */
export function applyTemplate(plan: Plan, id: string): Plan {
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) return plan;
  const needed =
    Math.max(
      ...template.cells.flatMap((c) => c.fabrics.map((f) => RAILS.findIndex((r) => r === f))),
    ) + 1;
  let next = plan;
  while (next.fabrics.length < needed) {
    const more = addFabric(next);
    if (more === next) return plan;
    next = more;
  }
  const real = (f: string): string => next.fabrics[RAILS.findIndex((r) => r === f)]!.id;
  const cells = template.cells.map((c) => ({ ...c, fabrics: c.fabrics.map(real) }));
  return settleBlock({ ...next, block: { size: next.block.size, per: template.per, cells } });
}

export function setPer(plan: Plan, per: number): Plan {
  const { block } = plan;
  if (per < 1 || per > MAX_PER || per === block.per) return plan;
  const cells = Array.from(
    { length: per * per },
    (_, i) => block.cells[(Math.floor(i / per) % block.per) * block.per + ((i % per) % block.per)]!,
  );
  return { ...plan, block: { ...block, per, cells } };
}

export const setCell = (plan: Plan, index: number, next: Cell): Plan => ({
  ...plan,
  block: { ...plan.block, cells: plan.block.cells.map((c, i) => (i === index ? next : c)) },
});

/** The same cell as another kind of unit, keeping its fabrics where they still fit. */
export function changeKind(plan: Plan, from: Cell, kind: UnitKind): Cell {
  const { min, max } = UNITS[kind];
  const wanted = kind === 'rails' ? 3 : min;
  const others = plan.fabrics.map((f) => f.id).filter((f) => !from.fabrics.includes(f));
  const pool = [...from.fabrics, ...others];
  const fabrics = Array.from({ length: Math.min(max, wanted) }, (_, i) => pool[i % pool.length]!);
  return { kind, fabrics, turn: UNITS[kind].turns ? from.turn : 0 };
}

/** Sizes are not converted between systems: the plan starts from the other system's usual sizes. */
export function switchSystem(plan: Plan, system: System): Plan {
  if (system === plan.system) return plan;
  const d = DEFAULTS[system];
  return settleBlock({
    ...plan,
    system,
    size: plan.size.kind === 'grid' ? plan.size : d.size,
    block: { ...plan.block, size: d.block },
    seamPair: d.seamPair,
    usable: d.usable,
    sash: { ...plan.sash, width: 0 },
    border: { ...plan.border, width: 0 },
    binding: { ...plan.binding, width: plan.binding.width === 0 ? 0 : d.binding },
  });
}

// Reading saved plans. Everything is checked, and only known fields are copied.

type Fields = Readonly<Record<string, unknown>>;
function fail(what: string): never {
  throw new RangeError(`Not a valid plan: ${what}.`);
}
const fieldsOf = (v: unknown, what: string): Fields =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Fields) : fail(what);
const listOf = (v: unknown, max: number, what: string): readonly unknown[] =>
  Array.isArray(v) && v.length <= max ? (v as readonly unknown[]) : fail(what);
const textOf = (v: unknown, max: number, what: string): string =>
  typeof v === 'string' && v.trim() !== '' && v.length <= max ? v : fail(what);
const whole = (v: unknown, min: number, max: number, what: string, step = 1): number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max && v % step === 0
    ? v
    : fail(what);
const oneOf = <T>(v: unknown, choices: readonly T[], what: string): T =>
  choices.find((c) => c === v) ?? fail(what);
const NAME_LIMIT = 80;

function readSize(v: unknown, system: System): QuiltSize {
  const f = fieldsOf(v, 'size');
  const q = MEASURES[system].quilt;
  if (f.kind === 'grid')
    return {
      kind: 'grid',
      across: whole(f.across, 1, MAX_BLOCKS, 'blocks across'),
      down: whole(f.down, 1, MAX_BLOCKS, 'blocks down'),
    };
  if (f.kind !== 'target') fail('size');
  return {
    kind: 'target',
    width: whole(f.width, q.min, q.max, 'width'),
    height: whole(f.height, q.min, q.max, 'height'),
  };
}

function readBlock(v: unknown, system: System, ids: readonly string[]): Block {
  const f = fieldsOf(v, 'block');
  const { min, max, step } = MEASURES[system].block;
  const per = whole(f.per, 1, MAX_PER, 'cells');
  const cells = listOf(f.cells, MAX_PER ** 2, 'cells').map((raw): Cell => {
    const c = fieldsOf(raw, 'cell');
    const kind = oneOf(c.kind, UNIT_KINDS, 'unit');
    const fabrics = listOf(c.fabrics, UNITS[kind].max, 'unit fabrics').map((id) =>
      oneOf(id, ids, 'unit fabric'),
    );
    if (fabrics.length < UNITS[kind].min) fail('unit fabrics');
    return { kind, fabrics, turn: whole(c.turn, 0, 3, 'turn') as Turn };
  });
  if (cells.length !== per * per) fail('cells');
  return { size: whole(f.size, min, max, 'block size', step), per, cells };
}

function readFabrics(v: unknown): readonly Fabric[] {
  const fabrics = listOf(v, MAX_FABRICS, 'fabrics').map((raw): Fabric => {
    const f = fieldsOf(raw, 'fabric');
    return {
      id: typeof f.id === 'string' && FABRIC_ID.test(f.id) ? f.id : fail('fabric id'),
      name: textOf(f.name, NAME_LIMIT, 'fabric name'),
      swatch: oneOf(f.swatch, SWATCHES, 'swatch'),
    };
  });
  if (fabrics.length === 0 || new Set(fabrics.map((f) => f.id)).size !== fabrics.length)
    fail('fabrics');
  return fabrics;
}

/** Returns a clean copy, or throws a RangeError. A plan that no list can be made from is refused too. */
export function parsePlan(value: unknown): Plan {
  const f = fieldsOf(value, 'plan');
  const system = oneOf<System>(f.system, ['in', 'cm'], 'unit system');
  const m = MEASURES[system];
  const fabrics = readFabrics(f.fabrics);
  const ids = fabrics.map((x) => x.id);
  const edge = (v: unknown, what: string): Edge => {
    const e = fieldsOf(v, what);
    return {
      width: whole(e.width, 0, m.edge.max, what, m.edge.step),
      fabric: oneOf(e.fabric, ids, what),
    };
  };
  const bindingFields = fieldsOf(f.binding, 'binding');
  if (typeof f.oversize !== 'boolean') fail('trim setting');
  const plan: Plan = {
    id: textOf(f.id, 64, 'id'),
    name: textOf(f.name, NAME_LIMIT, 'name'),
    system,
    createdAt: whole(f.createdAt, 0, Number.MAX_SAFE_INTEGER, 'date'),
    updatedAt: whole(f.updatedAt, 0, Number.MAX_SAFE_INTEGER, 'date'),
    size: readSize(f.size, system),
    block: readBlock(f.block, system, ids),
    fabrics,
    nextFabric: whole(
      f.nextFabric,
      Math.max(...ids.map(fabricIndex)) + 1,
      MOST_FABRIC_IDS,
      'fabric count',
    ),
    sash: edge(f.sash, 'sashing'),
    border: edge(f.border, 'border'),
    binding: {
      width: oneOf(bindingFields.width, [0, ...m.binding], 'binding'),
      fabric: oneOf(bindingFields.fabric, ids, 'binding'),
    },
    seamPair: oneOf(f.seamPair, m.seamPairs, 'seam'),
    usable: oneOf(f.usable, m.usable, 'fabric width'),
    oversize: f.oversize,
    spare: oneOf(f.spare, SPARES, 'spare cloth'),
    cut: listOf(f.cut, 200, 'ticks').map((k) => textOf(k, 200, 'tick')),
    finished: listOf(f.finished, MAX_FABRICS, 'finished fabrics').map((k) =>
      textOf(k, 8, 'finished fabric'),
    ),
    lastCutAt: f.lastCutAt === null ? null : whole(f.lastCutAt, 0, Number.MAX_SAFE_INTEGER, 'date'),
  };
  if (problemOf(plan)) fail('block or size');
  return plan;
}
