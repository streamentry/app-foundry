/** Geometry for the timer dial. The ring is 60 bars; one full lap is 15 minutes, so each bar is 15 seconds. */

export const DIAL_BARS = 60;
export const LAP_SECONDS = 15 * 60;
export const BAR_SECONDS = LAP_SECONDS / DIAL_BARS;
/** The bar where the 8-minute threshold of a lap sits (480 s / 15 s). */
export const THRESHOLD_BAR = (8 * 60) / BAR_SECONDS;

export interface DialState {
  /** 1 for the first 15 minutes, 2 for the next, and so on. */
  readonly lap: number;
  /** Seconds into the current lap, 0 when nothing is timed yet, up to 900. */
  readonly lapSeconds: number;
  /** For each bar, the index of the timed segment that covers it, or -1 when the bar is empty. */
  readonly bars: readonly number[];
  readonly pastThreshold: boolean;
}

/** `seconds` holds each timed segment's seconds in the order they happened. */
export function dialState(seconds: readonly number[]): DialState {
  const clean = seconds.map((s) => (Number.isFinite(s) && s > 0 ? Math.floor(s) : 0));
  const total = clean.reduce((n, s) => n + s, 0);
  if (total === 0) return { lap: 1, lapSeconds: 0, bars: Array<number>(DIAL_BARS).fill(-1), pastThreshold: false };
  const lapIndex = Math.floor((total - 1) / LAP_SECONDS);
  const lapStart = lapIndex * LAP_SECONDS;
  const lapSeconds = total - lapStart;
  const filled = Math.floor(lapSeconds / BAR_SECONDS);
  const bars: number[] = [];
  for (let b = 0; b < DIAL_BARS; b += 1) {
    if (b >= filled) { bars.push(-1); continue; }
    let at = lapStart + b * BAR_SECONDS;
    let index = 0;
    while (index < clean.length - 1 && at >= (clean[index] ?? 0)) { at -= clean[index] ?? 0; index += 1; }
    bars.push(index);
  }
  return { lap: lapIndex + 1, lapSeconds, bars, pastThreshold: lapSeconds >= 8 * 60 };
}
