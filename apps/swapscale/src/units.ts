/**
 * Swapscale's unit catalogue. Every unit converts through its category's base unit:
 *   linear:  base = value × factor
 *   affine:  base = (value + offset) × scale      (temperature, base kelvin)
 *   inverse: base = k ÷ value                     (fuel economy, base litres per 100 km)
 * Factors are the exact legal definitions where one exists (inch = 0.0254 m, pound = 0.45359237 kg,
 * US gallon = 231 in³ = 3.785411784 L, imperial gallon = 4.54609 L, thermochemical calorie = 4.184 J).
 * Symbols are international and are not translated; names live in the i18n tables.
 */
export type CategoryId =
  | 'length' | 'mass' | 'volume' | 'temperature' | 'area' | 'speed' | 'time' | 'data' | 'pressure' | 'energy' | 'fuel';

export type UnitRule =
  | { readonly kind: 'linear'; readonly factor: number }
  | { readonly kind: 'affine'; readonly scale: number; readonly offset: number }
  | { readonly kind: 'inverse'; readonly k: number };

export interface Unit {
  readonly id: UnitId;
  readonly symbol: string;
  readonly rule: UnitRule;
}

export interface Category {
  readonly id: CategoryId;
  readonly units: readonly Unit[];
  /** The pair a category opens with until the user picks another. */
  readonly defaultPair: readonly [UnitId, UnitId];
  /** Negative values make sense (temperature only); other categories offer a "00" key instead of ±. */
  readonly signed: boolean;
}

const lin = (factor: number): UnitRule => ({ kind: 'linear', factor });

const US_GALLON = 3.785411784; // litres
const UK_GALLON = 4.54609; // litres
const MILE = 1.609344; // kilometres

export const UNIT_IDS = [
  // length
  'mm', 'cm', 'm', 'km', 'in', 'ft', 'yd', 'mi', 'nmi',
  // mass
  'mg', 'g', 'kg', 't', 'oz', 'lb', 'st', 'tonUS',
  // volume
  'ml', 'l', 'm3', 'tsp', 'tbsp', 'flozUS', 'cupUS', 'cupMetric', 'ptUS', 'qtUS', 'galUS', 'flozUK', 'ptUK', 'galUK',
  // temperature
  'c', 'f', 'k',
  // area
  'cm2', 'm2', 'km2', 'ha', 'in2', 'ft2', 'yd2', 'ac', 'mi2',
  // speed
  'mps', 'kmh', 'mph', 'kn', 'fps',
  // time
  'ms', 's', 'min', 'h', 'd', 'wk',
  // data
  'bit', 'byte', 'kb', 'mb', 'gb', 'tb', 'kib', 'mib', 'gib', 'tib',
  // pressure
  'pa', 'kpa', 'bar', 'psi', 'atm', 'mmhg', 'inhg',
  // energy
  'j', 'kj', 'cal', 'kcal', 'wh', 'kwh', 'btu',
  // fuel economy
  'l100km', 'kml', 'mpgUS', 'mpgUK',
] as const;
export type UnitId = (typeof UNIT_IDS)[number];

const u = (id: UnitId, symbol: string, rule: UnitRule): Unit => ({ id, symbol, rule });

export const CATEGORIES: readonly Category[] = [
  {
    id: 'length', signed: false, defaultPair: ['cm', 'in'],
    units: [
      u('mm', 'mm', lin(0.001)), u('cm', 'cm', lin(0.01)), u('m', 'm', lin(1)), u('km', 'km', lin(1000)),
      u('in', 'in', lin(0.0254)), u('ft', 'ft', lin(0.3048)), u('yd', 'yd', lin(0.9144)),
      u('mi', 'mi', lin(1609.344)), u('nmi', 'nmi', lin(1852)),
    ],
  },
  {
    id: 'mass', signed: false, defaultPair: ['kg', 'lb'],
    units: [
      u('mg', 'mg', lin(1e-6)), u('g', 'g', lin(0.001)), u('kg', 'kg', lin(1)), u('t', 't', lin(1000)),
      u('oz', 'oz', lin(0.028349523125)), u('lb', 'lb', lin(0.45359237)), u('st', 'st', lin(6.35029318)),
      u('tonUS', 'ton', lin(907.18474)),
    ],
  },
  {
    id: 'volume', signed: false, defaultPair: ['cupUS', 'ml'],
    units: [
      u('ml', 'mL', lin(0.001)), u('l', 'L', lin(1)), u('m3', 'm³', lin(1000)),
      u('tsp', 'tsp', lin(US_GALLON / 768)), u('tbsp', 'tbsp', lin(US_GALLON / 256)),
      u('flozUS', 'fl oz', lin(US_GALLON / 128)), u('cupUS', 'cup', lin(US_GALLON / 16)),
      u('cupMetric', 'cup', lin(0.25)), u('ptUS', 'pt', lin(US_GALLON / 8)), u('qtUS', 'qt', lin(US_GALLON / 4)),
      u('galUS', 'gal', lin(US_GALLON)), u('flozUK', 'fl oz', lin(UK_GALLON / 160)),
      u('ptUK', 'pt', lin(UK_GALLON / 8)), u('galUK', 'gal', lin(UK_GALLON)),
    ],
  },
  {
    id: 'temperature', signed: true, defaultPair: ['c', 'f'],
    units: [
      u('c', '°C', { kind: 'affine', scale: 1, offset: 273.15 }),
      u('f', '°F', { kind: 'affine', scale: 5 / 9, offset: 459.67 }),
      u('k', 'K', { kind: 'affine', scale: 1, offset: 0 }),
    ],
  },
  {
    id: 'area', signed: false, defaultPair: ['m2', 'ft2'],
    units: [
      u('cm2', 'cm²', lin(1e-4)), u('m2', 'm²', lin(1)), u('km2', 'km²', lin(1e6)), u('ha', 'ha', lin(1e4)),
      u('in2', 'in²', lin(0.00064516)), u('ft2', 'ft²', lin(0.09290304)), u('yd2', 'yd²', lin(0.83612736)),
      u('ac', 'ac', lin(4046.8564224)), u('mi2', 'mi²', lin(2589988.110336)),
    ],
  },
  {
    id: 'speed', signed: false, defaultPair: ['kmh', 'mph'],
    units: [
      u('mps', 'm/s', lin(1)), u('kmh', 'km/h', lin(1 / 3.6)), u('mph', 'mph', lin(0.44704)),
      u('kn', 'kn', lin(1852 / 3600)), u('fps', 'ft/s', lin(0.3048)),
    ],
  },
  {
    id: 'time', signed: false, defaultPair: ['min', 'h'],
    units: [
      u('ms', 'ms', lin(0.001)), u('s', 's', lin(1)), u('min', 'min', lin(60)), u('h', 'h', lin(3600)),
      u('d', 'd', lin(86400)), u('wk', 'wk', lin(604800)),
    ],
  },
  {
    id: 'data', signed: false, defaultPair: ['mb', 'gb'],
    units: [
      u('bit', 'bit', lin(0.125)), u('byte', 'B', lin(1)), u('kb', 'kB', lin(1e3)), u('mb', 'MB', lin(1e6)),
      u('gb', 'GB', lin(1e9)), u('tb', 'TB', lin(1e12)), u('kib', 'KiB', lin(1024)), u('mib', 'MiB', lin(1024 ** 2)),
      u('gib', 'GiB', lin(1024 ** 3)), u('tib', 'TiB', lin(1024 ** 4)),
    ],
  },
  {
    id: 'pressure', signed: false, defaultPair: ['bar', 'psi'],
    units: [
      u('pa', 'Pa', lin(1)), u('kpa', 'kPa', lin(1000)), u('bar', 'bar', lin(1e5)),
      // psi = lbf/in² = 0.45359237 kg × 9.80665 m/s² ÷ 0.0254² m²
      u('psi', 'psi', lin((0.45359237 * 9.80665) / 0.0254 ** 2)), u('atm', 'atm', lin(101325)),
      u('mmhg', 'mmHg', lin(133.322387415)), u('inhg', 'inHg', lin(3386.389)),
    ],
  },
  {
    id: 'energy', signed: false, defaultPair: ['kcal', 'kj'],
    units: [
      u('j', 'J', lin(1)), u('kj', 'kJ', lin(1000)), u('cal', 'cal', lin(4.184)), u('kcal', 'kcal', lin(4184)),
      u('wh', 'Wh', lin(3600)), u('kwh', 'kWh', lin(3.6e6)), u('btu', 'BTU', lin(1055.05585262)),
    ],
  },
  {
    id: 'fuel', signed: false, defaultPair: ['l100km', 'mpgUS'],
    units: [
      u('l100km', 'L/100 km', lin(1)), u('kml', 'km/L', { kind: 'inverse', k: 100 }),
      u('mpgUS', 'mpg', { kind: 'inverse', k: (100 * US_GALLON) / MILE }),
      u('mpgUK', 'mpg', { kind: 'inverse', k: (100 * UK_GALLON) / MILE }),
    ],
  },
];

export const CATEGORY_IDS: readonly CategoryId[] = CATEGORIES.map((c) => c.id);

const BY_CATEGORY = new Map<CategoryId, Category>(CATEGORIES.map((c) => [c.id, c]));
const UNIT_CATEGORY = new Map<UnitId, CategoryId>();
const UNITS = new Map<UnitId, Unit>();
for (const c of CATEGORIES) for (const unit of c.units) { UNIT_CATEGORY.set(unit.id, c.id); UNITS.set(unit.id, unit); }

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && BY_CATEGORY.has(value as CategoryId);
}

export function isUnitId(value: unknown): value is UnitId {
  return typeof value === 'string' && UNITS.has(value as UnitId);
}

export function category(id: CategoryId): Category {
  const found = BY_CATEGORY.get(id);
  if (!found) throw new Error(`Unknown category ${id}`);
  return found;
}

export function unit(id: UnitId): Unit {
  const found = UNITS.get(id);
  if (!found) throw new Error(`Unknown unit ${id}`);
  return found;
}

export function categoryOf(id: UnitId): CategoryId {
  const found = UNIT_CATEGORY.get(id);
  if (!found) throw new Error(`Unknown unit ${id}`);
  return found;
}
