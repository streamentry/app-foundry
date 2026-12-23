/**
 * Carton label: warm paper, black print, thick rules. Green is reserved for the lowest rung and rust for
 * a price that rose or went old. Every text pair the screens use is at least 4.5:1 (tests/palette.test.mjs).
 */
export interface Ink {
  ground: string; label: string; press: string; ink: string; onInk: string; muted: string; rule: string;
  best: string; bestWash: string; high: string; highWash: string;
}
export const light: Ink = {
  ground: '#F2ECE1', label: '#FFFDF8', press: '#E6DCCB', ink: '#1B1611', onInk: '#FFFDF8', muted: '#61564A', rule: '#CFC3AF',
  best: '#17613A', bestWash: '#DCEEDF', high: '#9A3412', highWash: '#F8E3D6',
};
export const dark: Ink = {
  ground: '#14110D', label: '#201B15', press: '#322A21', ink: '#F4EDE1', onInk: '#17130E', muted: '#B8AB99', rule: '#443A2E',
  best: '#7FD6A0', bestWash: '#17301F', high: '#FFAA80', highWash: '#3B2114',
};
