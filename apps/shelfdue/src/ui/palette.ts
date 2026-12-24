/**
 * A shelf edge under shop lighting: steel behind, white labels on it, ink print. Three colours carry meaning and
 * nothing else uses them. Date blue is a batch with time left. Sticker yellow is a markdown, as on the stickers
 * themselves, always under ink. Pull red is stock past its date and anything deleted. Each comes with a symbol
 * and a word. Text pairs are held to 4.5:1 and shapes to 3:1 by tests/palette.test.mjs.
 */
export interface Paint {
  /** The shelf: behind everything. */
  steel: string;
  /** Labels lying on the shelf. */
  label: string;
  press: string;
  ink: string;
  onInk: string;
  faded: string;
  rule: string;
  /** The shelf rail and chart bars that carry no state. */
  rail: string;
  blue: string;
  blueWash: string;
  /** The sticker itself. Only ever a fill, with `onSticker` on it. */
  sticker: string;
  onSticker: string;
  /** Markdown as text or a symbol on a label. */
  mark: string;
  markWash: string;
  pull: string;
  onPull: string;
  pullWash: string;
}
export const light: Paint = {
  steel: '#EEF0F2',
  label: '#FFFFFF',
  press: '#DDE1E6',
  ink: '#141A22',
  onInk: '#FFFFFF',
  faded: '#4F5967',
  rule: '#C3C9D1',
  rail: '#6B7684',
  blue: '#1D4F91',
  blueWash: '#DCE8F7',
  sticker: '#FFD43B',
  onSticker: '#141A22',
  mark: '#6F4A00',
  markWash: '#FFF1BF',
  pull: '#B3261E',
  onPull: '#FFFFFF',
  pullWash: '#FADCD9',
};
export const dark: Paint = {
  steel: '#0E1217',
  label: '#1A2028',
  press: '#2A323D',
  ink: '#EEF1F4',
  onInk: '#0E1217',
  faded: '#A9B3BF',
  rule: '#47515E',
  rail: '#8A96A5',
  blue: '#8DB9F2',
  blueWash: '#172A45',
  sticker: '#FFD43B',
  onSticker: '#141A22',
  mark: '#F5C84B',
  markWash: '#3A2E0A',
  pull: '#FF9C92',
  onPull: '#2A0B08',
  pullWash: '#45201C',
};
