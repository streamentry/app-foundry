import type { Part } from '../core/job.ts';

/** The table in DESIGN.md. `tests/looks.test.mjs` compares the two and computes the contrasts. */
export type Colors = {
  readonly table: string;
  readonly cloth: string;
  readonly ink: string;
  readonly chalk: string;
  readonly line: string;
  readonly tape: string;
  readonly ontape: string;
  readonly link: string;
  readonly good: string;
  readonly stop: string;
  /** What fills a piece, by the part of the furniture it covers. */
  readonly parts: Readonly<Record<Part, string>>;
};

export const light: Colors = {
  table: '#E8EDEF',
  cloth: '#FBFCFC',
  ink: '#13212C',
  chalk: '#51616D',
  line: '#BECAD1',
  tape: '#F3C22F',
  ontape: '#13212C',
  link: '#15597F',
  good: '#1F6245',
  stop: '#A02A1E',
  parts: {
    seat: '#CFE3EE',
    back: '#F4D9C6',
    arm: '#D3E6D2',
    cushion: '#E4D9EE',
    band: '#F3E7B8',
    wing: '#C9E6E1',
    other: '#DDE1E4',
  },
};

export const dark: Colors = {
  table: '#10191F',
  cloth: '#1C2932',
  ink: '#EDF2F4',
  chalk: '#A9B8C1',
  line: '#35464F',
  tape: '#F3C22F',
  ontape: '#13212C',
  link: '#8CC8EA',
  good: '#83D2AA',
  stop: '#FF9E8F',
  parts: {
    seat: '#28485C',
    back: '#5E4030',
    arm: '#2F4F38',
    cushion: '#4A3D5E',
    band: '#574A1E',
    wing: '#1F4F4B',
    other: '#3E4951',
  },
};
