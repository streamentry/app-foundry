export const initial = {
  index: -1,
  end: 0,
  cycles: 1,
  done: 0,
  on: false,
  hour: 14,
  history: [] as number[],
};
export function stage(d: typeof initial) {
  return d.index === 2 * d.cycles ? 'Open chest' : d.index % 2 === 0 ? 'Turn left' : 'Turn right';
}
export function advance(d: typeof initial, now: number, skip = false) {
  if (d.index < 0 || d.index > 2 * d.cycles || (!skip && (!d.end || now < d.end))) return d;
  return { ...d, index: d.index + 1, end: 0, done: d.done + Number(!skip) };
}
