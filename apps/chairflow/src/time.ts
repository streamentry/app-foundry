export function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 60), seconds % 60].map((v) => String(v).padStart(2, '0')).join(':');
}
export function today(t: number, now: number) {
  return new Date(t).toDateString() === new Date(now).toDateString();
}
export const credit = (history: number[], now: number) => [now, ...history].slice(0, 365);
