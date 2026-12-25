import type { Length } from './tape.ts';

/** A calendar day on this phone, YYYY-MM-DD. */
export type Day = string;

/** `file` is a bare name in the app's picture folder, because the folder itself moves with app updates. */
export type Picture = { readonly file: string; readonly w: number; readonly h: number };

/** A picture of one side of the house. Without a picture it is a sketch grid. */
export type View = {
  readonly id: string;
  readonly name: string;
  readonly picture: Picture | null;
  readonly addedOn: Day;
};

/** One output of the controller. `no` is what is printed on the controller. */
export type Station = {
  readonly id: string;
  readonly no: number;
  readonly name: string;
  readonly waters: string;
  /** What the owner notes about run times, in their own words. */
  readonly runtime: string;
  readonly walkedOn: Day | null;
  readonly addedOn: Day;
};

/** Where the foot of a flag stands: ten-thousandths of the picture's width and height, whole numbers. */
export type Place = { readonly view: string; readonly u: number; readonly v: number };

export const HEAD_KINDS = ['spray', 'rotor', 'drip', 'bubbler'] as const;
export type HeadKind = (typeof HEAD_KINDS)[number];
export const PART_KINDS = ['valvebox', 'shutoff', 'backflow', 'splice'] as const;
export type PartKind = (typeof PART_KINDS)[number];

export const HEAD_TROUBLES = ['leaking', 'blocked', 'tilted', 'notup', 'broken'] as const;
export const PART_TROUBLES = ['leaking', 'stuck', 'broken'] as const;
export type TroubleKind = (typeof HEAD_TROUBLES)[number] | (typeof PART_TROUBLES)[number];
export type Trouble = { readonly what: TroubleKind; readonly since: Day; readonly note: string };

export type Head = {
  readonly id: string;
  readonly station: string;
  readonly head: HeadKind | null;
  readonly at: Place;
  readonly note: string;
  readonly trouble: Trouble | null;
  readonly addedOn: Day;
};

/** One tape: how far it is from a point that will not move. */
export type Tape = { readonly from: string; readonly length: Length };

/** Something buried or forgotten. It may stand on a picture, or only be described by its tapes. */
export type Part = {
  readonly id: string;
  readonly part: PartKind;
  readonly name: string;
  /** Stations whose valves or wires are here. */
  readonly serves: readonly string[];
  readonly at: Place | null;
  readonly first: Tape | null;
  readonly second: Tape | null;
  /** The distance between the two fixed points, when it was measured. */
  readonly between: Length | null;
  readonly depth: Length | null;
  readonly note: string;
  readonly photo: Picture | null;
  readonly trouble: Trouble | null;
  readonly addedOn: Day;
};

export type About = { readonly kind: 'head' | 'part' | 'station'; readonly id: string };
export type Repair = {
  readonly id: string;
  readonly on: Day;
  readonly about: About;
  readonly did: string;
  readonly part: string;
  /** Hundredths of the owner's own currency. */
  readonly cost: number | null;
  /** The problem that this repair ended. */
  readonly closed: TroubleKind | null;
};

export const SEASON_KINDS = ['startup', 'midseason', 'winterize'] as const;
export type SeasonKind = (typeof SEASON_KINDS)[number];
export type SeasonList = {
  /** The day the owner chose. The app never proposes one. */
  readonly date: Day | null;
  readonly ticked: readonly string[];
  readonly finishedOn: Day | null;
};
export type Season = Readonly<Record<SeasonKind, SeasonList>>;

export type Yard = {
  readonly views: readonly View[];
  readonly stations: readonly Station[];
  readonly heads: readonly Head[];
  readonly parts: readonly Part[];
  readonly repairs: readonly Repair[];
  readonly season: Season;
};
