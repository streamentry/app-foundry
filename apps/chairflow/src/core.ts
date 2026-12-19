export const moves = [
  [
    'Seated march',
    'Hold the chair sides. Lift one bent knee gently and lower slowly. Repeat on the other side.',
  ],
  [
    'Ankle stretch',
    'Hold the sides. Lift one foot clear. Point your toes away, then back toward you. Lower and swap feet.',
  ],
  [
    'Open your chest',
    'Sit tall with arms at your sides. Draw shoulders back and down. Gently lift your chest for five seconds. Relax.',
  ],
];
export const initial = {
  route: 0,
  target: 3,
  count: 0,
  index: -1,
  done: 0,
  on: false,
  hour: 10,
  history: [] as number[],
};
export const routes = [[0, 1, 2], [0, 1], [2]];
export function advance(d: typeof initial, skip = false) {
  if (d.index < 0 || d.index >= routes[d.route]!.length) return d;
  if (skip) return { ...d, index: d.index + 1, count: 0 };
  const last = d.count + 1 === d.target;
  return { ...d, index: d.index + Number(last), count: last ? 0 : d.count + 1, done: d.done + 1 };
}
