/**
 * Lengths are whole numbers: sixteenths of an inch in an inch plan, millimetres in a metric plan. A plan has one
 * system and nothing converts between them, so a converted inch can never appear in a metric cutting list.
 */
export type System = 'in' | 'cm';

export interface Measures {
  /** Finest step a cut size may have: 1/8 in or 1 mm. */
  readonly cutStep: number;
  /** Smallest amount a shop cuts: 1/8 yd or 10 cm. */
  readonly shopStep: number;
  readonly shopUnit: number;
  readonly block: { readonly min: number; readonly max: number; readonly step: number };
  readonly quilt: { readonly min: number; readonly max: number; readonly step: number };
  readonly edge: { readonly max: number; readonly step: number };
  /** Usable width of the fabric between the selvedges. */
  readonly usable: readonly number[];
  /** Both seams together, so 0.75 cm (7.5 mm) is still a whole number. */
  readonly seamPairs: readonly number[];
  readonly binding: readonly number[];
  /** Added to the perimeter for corners and the closing join: 10 in or 25 cm. */
  readonly bindingExtra: number;
  /** Extra backing on each side: 4 in or 10 cm. */
  readonly overhang: number;
  /** Cloth lost in each join between backing panels: two 1/2 in seams or 2.5 cm. */
  readonly backingJoin: number;
  /** Extra size when triangle units are cut large and trimmed: 1/8 in or 4 mm. */
  readonly oversize: number;
}

export const MEASURES: Readonly<Record<System, Measures>> = {
  in: {
    cutStep: 2,
    shopStep: 72,
    shopUnit: 576,
    block: { min: 48, max: 384, step: 8 },
    quilt: { min: 192, max: 1920, step: 16 },
    edge: { max: 192, step: 4 },
    usable: [640, 672, 688, 704],
    seamPairs: [8, 12, 16],
    binding: [36, 40, 48],
    bindingExtra: 160,
    overhang: 64,
    backingJoin: 16,
    oversize: 2,
  },
  cm: {
    cutStep: 1,
    shopStep: 100,
    shopUnit: 1000,
    block: { min: 80, max: 600, step: 10 },
    quilt: { min: 300, max: 3000, step: 20 },
    edge: { max: 300, step: 5 },
    usable: [1000, 1060, 1100, 1400],
    seamPairs: [12, 15, 20],
    binding: [55, 60, 65],
    bindingExtra: 250,
    overhang: 100,
    backingJoin: 25,
    oversize: 4,
  },
};

/** The next multiple of `step`, or `n` itself when it already is one. */
export const ceilTo = (n: number, step: number): number => Math.ceil(n / step) * step;

export interface Range {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** One step up or down, landing on a multiple of the step and staying in range. */
export const stepBy = (n: number, direction: 1 | -1, { min, max, step }: Range): number =>
  Math.min(
    max,
    Math.max(
      min,
      direction === 1 ? (Math.floor(n / step) + 1) * step : (Math.ceil(n / step) - 1) * step,
    ),
  );

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** A count of `per`ths as a mixed number: 40 of 16 is "2 1/2". */
function mixed(n: number, per: number, joiner = ' '): string {
  const whole = Math.floor(n / per);
  const rest = n % per;
  if (rest === 0) return String(whole);
  const g = gcd(rest, per);
  const part = `${rest / g}/${per / g}`;
  return whole === 0 ? part : `${whole}${joiner}${part}`;
}

/** A size without its unit. Seams of 7.5 mm are the only half millimetres and are passed as 7.5. */
export const sizeNumber = (n: number, system: System): string =>
  system === 'in' ? mixed(n, 16) : String(Math.round(n * 10) / 100);

export const sizeText = (n: number, system: System): string => `${sizeNumber(n, system)} ${system}`;

/** The two sides of a rectangle with the unit said once. */
export const areaText = (width: number, height: number, system: System): string =>
  `${sizeNumber(width, system)} × ${sizeNumber(height, system)} ${system}`;

/** For screen readers, which read "2 1/2 in" as "two one half in". */
export function spokenSize(n: number, system: System): string {
  if (system === 'cm') return `${sizeNumber(n, system)} ${n === 10 ? 'centimeter' : 'centimeters'}`;
  return `${mixed(n, 16, ' and ')} ${n <= 16 ? 'inch' : 'inches'}`;
}

/** An amount to buy, in yards by eighths or metres by tenths. */
export function fabricText(n: number, system: System): string {
  const { shopUnit } = MEASURES[system];
  return system === 'in' ? `${mixed(n, shopUnit)} yd` : `${Math.round((n * 10) / shopUnit) / 10} m`;
}

export function spokenFabric(n: number, system: System): string {
  const { shopUnit } = MEASURES[system];
  if (system === 'in') return `${mixed(n, shopUnit, ' and ')} ${n <= shopUnit ? 'yard' : 'yards'}`;
  return `${Math.round((n * 10) / shopUnit) / 10} ${n === shopUnit ? 'meter' : 'meters'}`;
}
