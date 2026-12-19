export const initial = {
  interval: 20,
  on: false,
  phase: 'idle',
  end: 0,
  left: 0,
  history: [] as number[],
};
export function run(s: typeof initial, now: number, action: string) {
  switch (action) {
    case 'rest':
      return { ...s, phase: 'rest', end: now + 20000 };
    case 'pause':
      return { ...s, phase: 'paused', left: Math.max(0, s.end - now), end: 0 };
    case 'stop':
      return { ...s, phase: 'idle', end: 0 };
    case 'done':
      if (s.phase !== 'rest' || now < s.end) return s;
      return {
        ...s,
        history: [now, ...s.history].slice(0, 365),
        phase: 'work',
        end: now + s.interval * 60000,
      };
    default:
      return {
        ...s,
        phase: 'work',
        end:
          now + (action === 'resume' ? s.left : action === 'delay' ? 120000 : s.interval * 60000),
      };
  }
}
