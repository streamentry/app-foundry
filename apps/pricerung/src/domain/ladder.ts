const MIN_GAP = 10;
const SPAN = 110;

/** Space above a rung: proportional to its step up from the previous one, within a fixed overall span. */
export const rungGap = (step: number, widest: number): number => (widest > 0 ? MIN_GAP + (Math.max(0, step) / widest) * SPAN : MIN_GAP);
