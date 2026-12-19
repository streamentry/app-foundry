/**
 * How each move's pose (see `moves[i].phases[].to` in core.ts) drives the figure's joints.
 * Keys are [pose keyframes, output values]; rotations are in degrees. The view is mirror-like:
 * "left" moves toward the viewer's left so people can follow along without translating sides.
 */
export type Channel =
  | 'ux'
  | 'uy'
  | 'urot'
  | 'usx'
  | 'tsx'
  | 'hx'
  | 'hy'
  | 'hrot'
  | 'fx'
  | 'fy'
  | 'earL'
  | 'earR'
  | `${'al' | 'ar'}${'x' | 'y' | 'rot' | 'sc'}`
  | 'spread'
  | 'curl'
  | 'flip'
  | 'marks'
  | 'trailL'
  | 'trailR'
  | 'ox'
  | 'oy'
  | 'foot'
  | 'heel'
  | 'toe'
  | 'shin';
type Keys = readonly [readonly number[], readonly number[]];
export type Rig = {
  arms?: 'rest' | 'raised' | 'folded' | 'palms';
  trails?: 'head' | 'waist';
  marks?: true;
  sight?: true;
  orbit?: true;
  channels: Partial<Record<Channel, Keys>>;
};
const sides = [-1, 0, 1] as const;
const pair = (a: number): Keys => [sides, [-a, 0, a]];
const trailL: Keys = [
  [-1, -0.6, 0],
  [1, 0, 0],
];
const trailR: Keys = [
  [0, 0.6, 1],
  [0, 0, 1],
];
const ring = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const around = (r: number, f: (a: number) => number): Keys => [
  ring,
  ring.map((k) => Math.round(r * f((k * Math.PI) / 4) * 100) / 100),
];
const rolls = [0, 1, 2, 3, 4];

export const rigs: readonly Rig[] = [
  // Neck: a gentle turn. Features slide toward the turn and the far ear hides.
  {
    trails: 'head',
    channels: {
      fx: pair(6),
      hx: pair(1.5),
      earL: [sides, [0, 1, 1]],
      earR: [sides, [1, 1, 0]],
      trailL,
      trailR,
    },
  },
  // Neck: ear toward shoulder. The head tilts around the base of the neck.
  { trails: 'head', channels: { hrot: pair(13), hx: pair(2), trailL, trailR } },
  // Shoulders: open the chest. Arms ease back and down, the chest widens slightly.
  {
    marks: true,
    channels: {
      alx: [
        [0, 1],
        [0, -4],
      ],
      aly: [
        [0, 1],
        [0, 3],
      ],
      arx: [
        [0, 1],
        [0, 4],
      ],
      ary: [
        [0, 1],
        [0, 3],
      ],
      tsx: [
        [0, 1],
        [1, 1.06],
      ],
      uy: [
        [0, 1],
        [0, -1.5],
      ],
      marks: [
        [0, 1],
        [0, 1],
      ],
    },
  },
  // Shoulders: rolls. Lift, roll back, drop and settle; pose 4 looks like pose 0.
  {
    channels: {
      aly: [rolls, [0, -6, -4, 2, 0]],
      ary: [rolls, [0, -6, -4, 2, 0]],
      alx: [rolls, [0, 0, -3, -2, 0]],
      arx: [rolls, [0, 0, 3, 2, 0]],
      hy: [rolls, [0, 1.5, 1, 0, 0]],
    },
  },
  // Hands: uncurl. Fingers fan open and lengthen, then curl loosely.
  {
    arms: 'raised',
    channels: {
      spread: [
        [0, 1],
        [0, 1],
      ],
      curl: [
        [0, 1],
        [0.55, 1],
      ],
    },
  },
  // Hands: palm flips. The hand narrows as it turns and shows the palm side when up.
  {
    arms: 'palms',
    channels: {
      flip: [
        [-1, -0.05, 0.05, 1],
        [-1, -0.05, 0.05, 1],
      ],
    },
  },
  // Eyes: look into the distance. Gaze holds on the far tree; a sight line flows toward it.
  {
    sight: true,
    channels: {
      fx: [
        [0, 1],
        [0, 5],
      ],
      hx: [
        [0, 1],
        [0, 1.5],
      ],
    },
  },
  // Eyes: trace a slow circle. Pupils and a guide dot travel the same circle.
  {
    orbit: true,
    channels: {
      fx: around(3, Math.sin),
      fy: around(2.5, (a) => -Math.cos(a)),
      ox: around(8, Math.sin),
      oy: around(8, (a) => -Math.cos(a)),
    },
  },
  // Back: turn in your chair. Arms folded; torso, head and features turn together.
  {
    arms: 'folded',
    trails: 'waist',
    channels: {
      ux: pair(9),
      usx: [sides, [0.84, 1, 0.84]],
      hx: pair(4),
      fx: pair(7),
      trailL,
      trailR,
    },
  },
  // Back: side reach. One arm sweeps overhead while the upper body leans the other way.
  {
    channels: {
      urot: pair(9),
      hrot: pair(4),
      alrot: [
        [0, 1],
        [0, 158],
      ],
      alsc: [
        [0, 1],
        [1, 0.8],
      ],
      arrot: [
        [-1, 0],
        [-158, 0],
      ],
      arsc: [
        [-1, 0],
        [0.8, 1],
      ],
    },
  },
  // Ankles: point and flex, seen from the side. The foot turns at the ankle.
  { channels: { foot: [sides, [-18, 0, 24]] } },
  // Ankles: heel and toe raises. Heels lift around the toes; toes lift around the heels.
  {
    channels: {
      heel: [
        [0, 1],
        [0, 16],
      ],
      shin: [
        [0, 1],
        [0, -6],
      ],
      toe: [
        [-1, 0],
        [-14, 0],
      ],
    },
  },
];
