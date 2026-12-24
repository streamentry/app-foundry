/** What a station's flags look like. The number is always on the flag; color and shape only help the eye. */
export const SHAPES = ['disc', 'square', 'diamond', 'arch', 'drop'] as const;
export type Shape = (typeof SHAPES)[number];

/** Real marking flags come in these. `on` is the color of the number. */
export const STATION_COLORS = [
  { name: 'blue', fill: '#1D5BB8', on: '#FFFFFF' },
  { name: 'orange', fill: '#F28C28', on: '#14110C' },
  { name: 'yellow', fill: '#F7D634', on: '#14110C' },
  { name: 'pink', fill: '#F58CBB', on: '#14110C' },
  { name: 'white', fill: '#FFFFFF', on: '#14110C' },
  { name: 'red', fill: '#B4231B', on: '#FFFFFF' },
  { name: 'green', fill: '#23734A', on: '#FFFFFF' },
  { name: 'purple', fill: '#6A3D9E', on: '#FFFFFF' },
] as const;
export type StationColor = (typeof STATION_COLORS)[number];

export type Face = { readonly color: number; readonly shape: Shape };

/** Eight colors and five shapes have no common divisor, so a pair comes back only after forty stations. */
export function face(no: number): Face {
  const n = Math.max(0, no - 1);
  return { color: n % STATION_COLORS.length, shape: SHAPES[n % SHAPES.length] ?? 'disc' };
}
export const colorOf = (no: number): StationColor =>
  STATION_COLORS[face(no).color] ?? STATION_COLORS[0];
