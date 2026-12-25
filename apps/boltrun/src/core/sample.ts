import { addDays, type Day } from './days.ts';
import { INCH } from './grain.ts';
import type { Fabric, Job } from './job.ts';
import { presetPieces, type PresetKey } from './presets.ts';

/** Made-up jobs for store pictures (EXPO_PUBLIC_DEMO_SEED=1). Nobody's customers, nobody's fabric. */
const cloth = (over: Partial<Fabric>): Fabric => ({
  name: '',
  width: 54 * INCH,
  repeatV: 0,
  repeatH: 0,
  motifX: null,
  halfDrop: false,
  oneWay: false,
  mayRailroad: false,
  price: null,
  ...over,
});

export function sampleJobs(today: Day): Job[] {
  const make = (
    n: number,
    name: string,
    preset: PresetKey,
    fabric: Fabric,
    over: Partial<Job>,
  ): Job => ({
    id: `sample-${n}`,
    name,
    note: '',
    ruler: 'inch',
    fabric,
    pieces: presetPieces(preset, 'inch', () => '').map((p, i) => ({
      ...p,
      id: `sample-${n}-${i}`,
      typical: false,
    })),
    welt: { length: 0, strip: 1.5 * INCH, bias: true },
    seam: INCH / 2,
    waste: 5,
    spareRepeat: true,
    run: 'up',
    stage: 'draft',
    stageOn: addDays(today, -n),
    touchedOn: addDays(today, -n),
    ordered: null,
    finished: false,
    madeAt: 100 - n,
    ...over,
  });
  return [
    make(
      0,
      'Reading chair',
      'armchair',
      cloth({
        name: 'Fern print',
        repeatV: 27 * INCH,
        repeatH: 27 * INCH,
        mayRailroad: true,
        price: { minor: 4850, per: 'yard', currency: 'USD' },
      }),
      { welt: { length: 540 * INCH, strip: 1.5 * INCH, bias: true } },
    ),
    make(1, 'Hall wing chair', 'wing', cloth({ name: 'Moss velvet', oneWay: true }), {
      stage: 'quoted',
    }),
    make(
      2,
      'Window seat cushions',
      'cushion',
      cloth({ name: 'Ticking', repeatV: 13.5 * INCH, repeatH: 9 * INCH, halfDrop: true }),
      {},
    ),
    make(3, 'Guest headboard', 'headboard', cloth({ name: 'Oat linen', mayRailroad: true }), {}),
  ];
}
