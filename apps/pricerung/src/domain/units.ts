/** Units a supplier case can be sold in. `f` is the size in the dimension's base unit (gram, millilitre, each). */
export type Dim = 'weight' | 'volume' | 'count';
export type UnitId = 'lb' | 'oz' | 'kg' | 'g' | 'gal' | 'qt' | 'pt' | 'floz' | 'l' | 'ml' | 'each' | 'dozen';

export interface Unit { readonly dim: Dim; readonly f: number; readonly label: string; readonly spoken: string }

export const UNITS: Readonly<Record<UnitId, Unit>> = {
  lb: { dim: 'weight', f: 453.59237, label: 'lb', spoken: 'pound' },
  oz: { dim: 'weight', f: 28.349523125, label: 'oz', spoken: 'ounce' },
  kg: { dim: 'weight', f: 1000, label: 'kg', spoken: 'kilogram' },
  g: { dim: 'weight', f: 1, label: 'g', spoken: 'gram' },
  gal: { dim: 'volume', f: 3785.411784, label: 'gal', spoken: 'US gallon' },
  qt: { dim: 'volume', f: 946.352946, label: 'qt', spoken: 'US quart' },
  pt: { dim: 'volume', f: 473.176473, label: 'pt', spoken: 'US pint' },
  floz: { dim: 'volume', f: 29.5735295625, label: 'fl oz', spoken: 'US fluid ounce' },
  l: { dim: 'volume', f: 1000, label: 'L', spoken: 'litre' },
  ml: { dim: 'volume', f: 1, label: 'mL', spoken: 'millilitre' },
  each: { dim: 'count', f: 1, label: 'each', spoken: 'piece' },
  dozen: { dim: 'count', f: 12, label: 'dozen', spoken: 'dozen' },
};

export const isUnit = (v: unknown): v is UnitId => typeof v === 'string' && Object.hasOwn(UNITS, v);

export const unitsOf = (dim: Dim): readonly UnitId[] => (Object.keys(UNITS) as UnitId[]).filter((u) => UNITS[u].dim === dim);

/** Converts within one dimension. */
export function convert(value: number, from: UnitId, to: UnitId): number {
  if (UNITS[from].dim !== UNITS[to].dim) throw new RangeError('Units measure different things');
  return from === to ? value : (value * UNITS[from].f) / UNITS[to].f;
}
