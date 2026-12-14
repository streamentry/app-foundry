/** Bead dial geometry and bell timing. Pure: no React, no clock reads. */
export const BEADS = 60;
export const LATE_BELL_MS = 10_000;

/** Number of beads lit for a progress fraction (0..1). Non-finite input lights nothing. */
export function litBeads(progress: number, count: number = BEADS): number {
  if (!Number.isFinite(progress)) return 0;
  return Math.min(count, Math.max(0, Math.floor(progress * count)));
}

/** Bead centres on a circle inside a square of `size`, bead 0 at 12 o'clock, clockwise. */
export function beadPositions(size: number, inset: number, count: number = BEADS): { x: number; y: number }[] {
  const c = size / 2;
  const r = size / 2 - inset;
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count;
    out.push({ x: Math.round((c + r * Math.sin(a)) * 100) / 100, y: Math.round((c - r * Math.cos(a)) * 100) / 100 });
  }
  return out;
}

/** True when the end bell would arrive more than LATE_BELL_MS after the session's end. */
export function bellIsLate(endAt: number, now: number): boolean {
  return now - endAt > LATE_BELL_MS;
}
