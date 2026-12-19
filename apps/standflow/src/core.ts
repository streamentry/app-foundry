export type Pose = 'Sit' | 'Stand';
export const initial = {
  pose: 'Sit' as Pose,
  Sit: 30,
  Stand: 15,
  start: 0,
  end: 0,
  left: 0,
  on: false,
  history: [] as { pose: Pose; start: number; end: number }[],
};
export function move(d: typeof initial, now: number, next: Pose | 'Pause' | 'Resume' | 'End') {
  if (next === 'Resume') return { ...d, start: now, end: now + d.left, left: 0 };
  const end = Math.min(now, d.end);
  const history =
    d.start && end > d.start
      ? [{ pose: d.pose, start: d.start, end }, ...d.history].slice(0, 1000)
      : d.history;
  if (next === 'End' || next === 'Pause')
    return {
      ...d,
      history,
      start: 0,
      end: 0,
      left: next === 'Pause' ? Math.max(0, d.end - now) : 0,
    };
  return { ...d, history, start: now, end: now + d[next] * 60000, left: 0, pose: next };
}
export function minutes(d: typeof initial, now: number, pose: Pose) {
  const day = new Date(now).setHours(0, 0, 0, 0);
  return Math.floor(
    [...d.history, d].reduce(
      (n, r) =>
        n + (r.pose === pose ? Math.max(0, Math.min(r.end, now) - Math.max(day, r.start)) : 0),
      0,
    ) / 60000,
  );
}
