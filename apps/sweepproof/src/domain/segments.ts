/** Visit result breakdown as proportional segments for the progress bar. Pure: no React Native. */

export type SegmentKind = 'done' | 'skipped' | 'issue' | 'pending';

export interface Segment {
  readonly kind: SegmentKind;
  readonly count: number;
  readonly percent: number;
}

export interface SegmentCounts {
  readonly done: number;
  readonly skipped: number;
  readonly issues: number;
  readonly pending: number;
}

const KINDS: readonly SegmentKind[] = ['done', 'skipped', 'issue', 'pending'];

function countOf(c: SegmentCounts, kind: SegmentKind): number {
  switch (kind) {
    case 'done': return c.done;
    case 'skipped': return c.skipped;
    case 'issue': return c.issues;
    case 'pending': return c.pending;
  }
}

/**
 * Non-empty kinds in fixed order, with integer percents that sum to exactly 100.
 * Largest remainder: the leftover points go to the biggest fractional parts; ties go to the earlier kind.
 * No counts at all gives an empty list.
 */
export function visitSegments(c: SegmentCounts): Segment[] {
  const present = KINDS.map((kind) => ({ kind, count: countOf(c, kind) })).filter((s) => s.count > 0);
  const total = present.reduce((sum, s) => sum + s.count, 0);
  if (total === 0) return [];
  const floorSum = present.reduce((sum, s) => sum + Math.floor((s.count * 100) / total), 0);
  const ranked = present
    .map((s, index) => ({ kind: s.kind, index, rest: (s.count * 100) % total }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index);
  const bonus = new Set<SegmentKind>(ranked.slice(0, 100 - floorSum).map((r) => r.kind));
  return present.map((s) => ({
    kind: s.kind,
    count: s.count,
    percent: Math.floor((s.count * 100) / total) + (bonus.has(s.kind) ? 1 : 0),
  }));
}

const LABEL_WORDS: Readonly<Record<SegmentKind, (n: number) => string>> = {
  done: (n) => `${n} done`,
  skipped: (n) => `${n} skipped`,
  issue: (n) => `${n} ${n === 1 ? 'issue' : 'issues'}`,
  pending: (n) => `${n} not marked`,
};

/** Spoken summary of every count, in fixed order, including zeros: "4 done, 1 skipped, 0 issues, 5 not marked". */
export function segmentsLabel(c: SegmentCounts): string {
  return KINDS.map((kind) => LABEL_WORDS[kind](countOf(c, kind))).join(', ');
}
