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
export const moves = [
  [
    'Neck',
    'A gentle turn',
    'Keep your shoulders low. Turn your head a little left, return to center, then try the right.',
  ],
  [
    'Shoulders',
    'Open the chest',
    'Sit tall with arms relaxed. Ease your shoulders back and down, then release.',
  ],
  [
    'Hands',
    'Uncurl your hands',
    'Relax your wrists. Open your fingers slowly, then let them curl loosely again.',
  ],
  [
    'Eyes',
    'Look into the distance',
    'Look beyond your screen at something far away. Blink naturally. Keep looking until the next cue.',
  ],
  [
    'Back',
    'Turn in your chair',
    'Cross your arms loosely. Keep hips still and turn your upper body a little each way, returning to center.',
  ],
  [
    'Ankles',
    'Point and flex',
    'Hold the seat. Extend one leg a little, point your toes away, then draw them back. Switch feet.',
  ],
] as const;
export const areas = ['All', 'Neck', 'Shoulders', 'Hands', 'Eyes', 'Back', 'Ankles'] as const;
export function routine(area: number, seconds: number, seed: number) {
  const order = [1, 3, 2, 0, 5, 4];
  const start = area ? order.indexOf(area - 1) : seed % order.length;
  const count = seconds / 30;
  return Array.from({ length: count }, (_, i) => order[(start + i) % order.length]!);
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
