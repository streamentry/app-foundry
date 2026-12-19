export type Settings = {
  enabled: boolean;
  days: number[];
  start: number;
  end: number;
  interval: number;
  lunch: boolean;
  quietUntil: number;
  taps: boolean;
  lastBreak: number;
};
export const defaults: Settings = {
  enabled: false,
  days: [1, 2, 3, 4, 5],
  start: 9,
  end: 18,
  interval: 60,
  lunch: true,
  quietUntil: 0,
  taps: false,
  lastBreak: 0,
};
export function dayKey(d: Date) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
}
export function schedule(p: Settings, now: number) {
  const out: number[] = [];
  if (
    !p.enabled ||
    !p.days.length ||
    p.end <= p.start ||
    ![30, 45, 60, 90, 120].includes(p.interval)
  )
    return out;
  const earliest = Math.max(now + 5000, p.quietUntil, p.lastBreak + p.interval * 60000);
  // Construct each day in local time, including on DST weekends.
  const base = new Date(now);
  for (let i = 0; i < 21 && out.length < 48; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i, 12);
    if (!p.days.includes(d.getDay())) continue;
    for (let m = p.start * 60 + p.interval; m < p.end * 60 && out.length < 48; m += p.interval) {
      if (p.lunch && m >= 720 && m < 780) continue;
      const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60);
      if (t.getTime() >= earliest && t.getHours() * 60 + t.getMinutes() === m)
        out.push(t.getTime());
    }
  }
  return out;
}
export function untilTomorrow(now: number) {
  const d = new Date(now);
  d.setHours(24, 0, 0, 0);
  return d.getTime();
}
/** One beat of a looped movement demonstration. `to` is the pose the figure eases to by the end of the beat. */
export type Phase = { cue: string; ms: number; to: number; tap?: true; blink?: true };
export type Move = {
  area: number;
  title: string;
  detail: string;
  /** Pose at the start of every loop. The last beat must end at a pose that looks the same. */
  start: number;
  phases: readonly Phase[];
};
/** Move one way, hold, return; then the other way. About 10 s, close to five or six calm breaths a minute. */
function sides(first: string, second: string, sign: 1 | -1, go = 2000, hold = 1500, back = 1500) {
  return [
    { cue: first, ms: go, to: sign, tap: true },
    { cue: 'Hold', ms: hold, to: sign },
    { cue: 'Back to center', ms: back, to: 0 },
    { cue: second, ms: go, to: -sign, tap: true },
    { cue: 'Hold', ms: hold, to: -sign },
    { cue: 'Back to center', ms: back, to: 0 },
  ] as const satisfies readonly Phase[];
}
export const moves: readonly Move[] = [
  {
    area: 0,
    title: 'A gentle turn',
    detail:
      'Keep your shoulders low. Turn your head a little left, return to center, then try the right.',
    start: 0,
    phases: sides('Turn left', 'Turn right', -1),
  },
  {
    area: 0,
    title: 'Ear toward shoulder',
    detail:
      'Sit tall. Let one ear drift toward its shoulder, return to center, then switch sides. Keep both shoulders low.',
    start: 0,
    phases: sides('Tilt right', 'Tilt left', 1),
  },
  {
    area: 1,
    title: 'Open the chest',
    detail: 'Sit tall with arms relaxed. Ease your shoulders back and down, then release.',
    start: 0,
    phases: [
      { cue: 'Back and down', ms: 2500, to: 1, tap: true },
      { cue: 'Hold', ms: 2000, to: 1 },
      { cue: 'Release', ms: 2500, to: 0 },
      { cue: 'Rest', ms: 1000, to: 0 },
    ],
  },
  {
    area: 1,
    title: 'Slow shoulder rolls',
    detail:
      'Lift your shoulders toward your ears, roll them back, then let them drop. Keep the circles small and smooth.',
    start: 0,
    phases: [
      { cue: 'Lift', ms: 2000, to: 1, tap: true },
      { cue: 'Roll back', ms: 2000, to: 2 },
      { cue: 'Let them drop', ms: 2000, to: 3 },
      { cue: 'Settle', ms: 1500, to: 4 },
    ],
  },
  {
    area: 2,
    title: 'Uncurl your hands',
    detail: 'Relax your wrists. Open your fingers slowly, then let them curl loosely again.',
    start: 0,
    phases: [
      { cue: 'Open wide', ms: 2000, to: 1, tap: true },
      { cue: 'Hold', ms: 1000, to: 1 },
      { cue: 'Curl loosely', ms: 2000, to: 0 },
      { cue: 'Rest', ms: 1000, to: 0 },
    ],
  },
  {
    area: 2,
    title: 'Palm flips',
    detail:
      'Rest your forearms on your thighs. Slowly turn your palms up, then down. Keep your wrists soft.',
    start: -1,
    phases: [
      { cue: 'Palms up', ms: 2000, to: 1, tap: true },
      { cue: 'Hold', ms: 1500, to: 1 },
      { cue: 'Palms down', ms: 2000, to: -1, tap: true },
      { cue: 'Hold', ms: 1500, to: -1 },
    ],
  },
  {
    area: 3,
    title: 'Look into the distance',
    detail:
      'Look beyond your screen at something far away. Blink naturally. Keep looking until the next cue.',
    start: 1,
    phases: [
      { cue: 'Look far away', ms: 4400, to: 1 },
      { cue: 'Blink', ms: 600, to: 1, blink: true, tap: true },
    ],
  },
  {
    area: 3,
    title: 'Trace a slow circle',
    detail:
      'Keep your head still. Trace a slow, wide circle with your eyes, blink, then circle the other way.',
    start: 0,
    phases: [
      { cue: 'Circle slowly', ms: 4000, to: 8, tap: true },
      { cue: 'Blink', ms: 600, to: 8, blink: true },
      { cue: 'Circle back', ms: 4000, to: 0, tap: true },
      { cue: 'Blink', ms: 600, to: 0, blink: true },
    ],
  },
  {
    area: 4,
    title: 'Turn in your chair',
    detail:
      'Cross your arms loosely. Keep hips still and turn your upper body a little each way, returning to center.',
    start: 0,
    phases: sides('Turn left', 'Turn right', -1),
  },
  {
    area: 4,
    title: 'Side reach',
    detail:
      'Lift one arm and reach gently up and over. Keep both hips on the seat. Lower it, then switch sides.',
    start: 0,
    phases: sides('Reach right', 'Reach left', 1, 2500, 2000, 1500).map((p) =>
      p.cue === 'Back to center' ? { ...p, cue: 'Lower the arm' } : p,
    ),
  },
  {
    area: 5,
    title: 'Point and flex',
    detail:
      'Hold the seat. Extend one leg a little, point your toes away, then draw them back. Switch feet.',
    start: 0,
    phases: [
      { cue: 'Point your toes', ms: 2000, to: 1, tap: true },
      { cue: 'Hold', ms: 1000, to: 1 },
      { cue: 'Draw them back', ms: 2000, to: -1 },
      { cue: 'Hold', ms: 1000, to: -1 },
      { cue: 'Switch feet', ms: 2000, to: 0, tap: true },
    ],
  },
  {
    area: 5,
    title: 'Heel and toe raises',
    detail:
      'Feet flat under your knees. Lift both heels, lower them, then lift your toes. Keep it slow.',
    start: 0,
    phases: [
      { cue: 'Heels up', ms: 1500, to: 1, tap: true },
      { cue: 'Hold', ms: 1000, to: 1 },
      { cue: 'Lower', ms: 1500, to: 0 },
      { cue: 'Toes up', ms: 1500, to: -1, tap: true },
      { cue: 'Hold', ms: 1000, to: -1 },
      { cue: 'Lower', ms: 1500, to: 0 },
    ],
  },
];
export const areas = ['All', 'Neck', 'Shoulders', 'Hands', 'Eyes', 'Back', 'Ankles'] as const;
export const cycle = (m: Move) => m.phases.reduce((t, p) => t + p.ms, 0);
/** Which beat of a move is showing `elapsed` ms into its step. */
export function cueAt(m: Move, elapsed: number) {
  let t = ((elapsed % cycle(m)) + cycle(m)) % cycle(m);
  for (let i = 0; i < m.phases.length; i++) {
    if (t < m.phases[i]!.ms) return i;
    t -= m.phases[i]!.ms;
  }
  return m.phases.length - 1;
}
/** Loop fraction where the first held pose is reached: the still frame used under Reduce Motion. */
export function keyFraction(m: Move, beat = m.phases.findIndex((p) => p.to !== m.start)) {
  const i = Math.max(0, beat);
  return m.phases.slice(0, i + 1).reduce((t, p) => t + p.ms, 0) / cycle(m);
}
/**
 * One move per 30 s. Areas rotate so a three-minute break visits all six; within an area the two
 * variants alternate between consecutive breaks so a favorite area does not repeat the same move.
 */
export function routine(area: number, seconds: number, seed: number) {
  const order = [1, 3, 2, 0, 5, 4];
  const start = area ? order.indexOf(area - 1) : seed % order.length;
  const count = seconds / 30;
  return Array.from({ length: count }, (_, i) => {
    const a = order[(start + i) % order.length]!;
    return a * 2 + ((seed + i) % 2);
  });
}
export type Review = { at: number; version: string };
const reviewGap = 120 * 86400000;
/**
 * Native review request after repeat use: at least three completed breaks on three different local
 * days, at most once per app version and once per 120 days, and only after a later completed break.
 */
export function reviewDue(history: number[], last: Review | null, version: string, now: number) {
  if (new Set(history.map((t) => dayKey(new Date(t)))).size < 3) return false;
  if (!last) return true;
  if (last.version === version || now - last.at < reviewGap) return false;
  return history.some((t) => t > last.at + reviewGap);
}
export type Session = { steps: number[]; remaining: number; anchor: number | null };
export function left(s: Session, now: number) {
  return Math.max(0, s.remaining - (s.anchor === null ? 0 : Math.max(0, now - s.anchor)));
}
export function pause(s: Session, now: number): Session {
  return { ...s, remaining: left(s, now), anchor: null };
}
export function stage(s: Session, ms: number) {
  return Math.min(s.steps.length - 1, s.steps.length - Math.ceil(ms / 30000));
}
export function weekly(now: number, history: number[]) {
  const d = new Date(now);
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i - 6, 12);
    return {
      day: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][date.getDay()],
      count: history.filter((t) => dayKey(new Date(t)) === dayKey(date)).length,
    };
  });
}
