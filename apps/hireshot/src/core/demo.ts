import type { Hire, Shot, View } from './hire.ts';
import { shotPath } from './paths.ts';
import { at, dayOf, plusDays } from './time.ts';
import type { ViewKind } from './views.ts';

/** Made-up hires for store screenshots. The pictures are drawn by `scripts/draw-demo.mjs`; nobody real is named. */
const idOf = (n: number): string => `d0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
type Seed = {
  readonly name: string;
  readonly kind: ViewKind;
  readonly art: string;
  readonly back: boolean;
  readonly more?: Partial<View>;
};
const DIGGER: readonly Seed[] = [
  { name: 'Front', kind: 'side', art: 'digger-front', back: true },
  {
    name: 'Left side',
    kind: 'side',
    art: 'digger-left',
    back: true,
    more: { changed: 'Scratch behind the cab, about a hand long' },
  },
  { name: 'Rear', kind: 'side', art: 'digger-rear', back: true },
  { name: 'Right side', kind: 'side', art: 'digger-right', back: true },
  { name: 'Controls', kind: 'panel', art: 'digger-controls', back: false },
  {
    name: 'Hour meter',
    kind: 'meter',
    art: 'digger-hours',
    back: false,
    more: { outReading: '811.4' },
  },
  {
    name: 'Fuel gauge',
    kind: 'fuel',
    art: 'digger-fuel',
    back: false,
    more: { outReading: '3/4' },
  },
  {
    name: 'Existing damage',
    kind: 'wear',
    art: 'digger-wear',
    back: true,
    more: { damage: 'Two scratches on the rear cover' },
  },
];
const TRAILER: readonly Seed[] = [
  { name: 'Front', kind: 'side', art: 'trailer-front', back: false },
  { name: 'Left side', kind: 'side', art: 'trailer-left', back: false },
  { name: 'Rear', kind: 'side', art: 'trailer-rear', back: false },
  {
    name: 'Load floor',
    kind: 'other',
    art: 'trailer-floor',
    back: false,
    more: { damage: 'Split board' },
  },
];
const SANDER: readonly Seed[] = [
  { name: 'Side', kind: 'side', art: 'sander-side', back: true },
  { name: 'Drum', kind: 'other', art: 'sander-drum', back: true },
  {
    name: 'Cable',
    kind: 'other',
    art: 'sander-cable',
    back: true,
    more: { changed: 'Taped by the hire firm?' },
  },
];

/** Which drawing stands behind which path. */
export const demoArt = new Map<string, string>();

const MINUTE = 60_000;
function viewsOf(
  hire: number,
  seeds: readonly Seed[],
  outAt: number,
  backAt: number,
): readonly View[] {
  return seeds.map(({ name, kind, art, back, more }, i) => {
    const shot = (side: 'out' | 'back', ms: number): Shot => {
      const file = shotPath(idOf(hire), idOf(hire * 100 + i * 2 + (side === 'out' ? 0 : 1)));
      demoArt.set(file, `${art}-${side}`);
      return { file, at: ms + i * MINUTE, width: 1200, height: 1600, bytes: 330_000 + i * 21_000 };
    };
    return {
      id: idOf(hire * 1000 + i),
      name,
      kind,
      out: shot('out', outAt),
      back: back ? shot('back', backAt) : null,
      skip: null,
      damage: null,
      changed: null,
      lateAt: null,
      outReading: '',
      backReading: '',
      ...more,
    };
  });
}

export function demoHires(now: number): readonly Hire[] {
  const day = (n: number, hour: number, minute = 0): number =>
    at(plusDays(dayOf(now), n), hour, minute);
  const base = {
    agreement: '',
    note: '',
    settled: null,
    clearedAt: null,
    backAt: null,
    backFirstAt: null,
  };
  return [
    {
      ...base,
      id: idOf(1),
      thing: 'Mini excavator 1.8 t',
      firm: 'Northgate Plant Hire',
      agreement: 'NG-20418',
      outAt: day(-3, 7, 40),
      dueAt: day(1, 17),
      deposit: { minor: 50_000, mark: '$', places: 2 },
      views: viewsOf(1, DIGGER, day(-3, 7, 45), day(-1, 18, 5)),
      outFirstAt: day(-3, 7, 55),
      outDoneAt: day(-3, 7, 55),
    },
    {
      ...base,
      id: idOf(2),
      thing: 'Flatbed trailer',
      firm: 'Millbrook Trailers',
      outAt: day(-1, 16, 10),
      dueAt: day(4, 12),
      deposit: null,
      views: viewsOf(2, TRAILER, day(-1, 16, 12), 0),
      outFirstAt: day(-1, 16, 20),
      outDoneAt: day(-1, 16, 20),
    },
    {
      ...base,
      id: idOf(3),
      thing: 'Floor sander',
      firm: 'Corner Tool Hire',
      outAt: day(-12, 9),
      dueAt: day(-10, 9),
      deposit: { minor: 12_000, mark: '$', places: 2 },
      views: viewsOf(3, SANDER, day(-12, 9, 5), day(-10, 8, 30)),
      outFirstAt: day(-12, 9, 10),
      outDoneAt: day(-12, 9, 10),
      backAt: day(-10, 8, 40),
      backFirstAt: day(-10, 8, 40),
    },
  ];
}
