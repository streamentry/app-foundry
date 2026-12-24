/**
 * A steel counter at service: cool grey, white cards, dark ink. Orange is only what still has to be made, green only
 * what is ready, berry only what ran out or was thrown away. Text pairs are held to 4.5:1 by tests/palette.test.mjs.
 */
export interface Ink {
  ground: string; card: string; press: string; ink: string; onInk: string; muted: string; rule: string; steel: string;
  heat: string; heatWash: string; ready: string; readyWash: string; out: string; outWash: string;
}
export const light: Ink = {
  ground: '#E9EDEF', card: '#FFFFFF', press: '#D8DFE3', ink: '#12202B', onInk: '#FFFFFF', muted: '#4C5C68', rule: '#C3CDD3', steel: '#7C8E9A',
  heat: '#A83E08', heatWash: '#FCE6D6', ready: '#0B6656', readyWash: '#D3EEE7', out: '#A3123A', outWash: '#FBE0E7',
};
export const dark: Ink = {
  ground: '#0E1519', card: '#19242B', press: '#283740', ink: '#EAF1F4', onInk: '#0E1519', muted: '#A7B7C1', rule: '#3A4A54', steel: '#7A8E9A',
  heat: '#FFA366', heatWash: '#3D2413', ready: '#6FD9C2', readyWash: '#123530', out: '#FF9AB3', outWash: '#401A26',
};
