import { UNITS } from './block.ts';
import type { CutLine, CutPlan, LongPiece, StripSet, Use } from './cutlist.ts';
import { areaText, fabricText, sizeText, type System } from './measure.ts';
import type { Plan } from './plan.ts';

/** What the pieces are for, as it reads after "for". */
const PURPOSE: Readonly<Record<Use, string>> = {
  square: 'plain squares',
  triangles: 'triangles',
  goose: 'geese',
  sky: 'goose corners',
  sash: 'sashing between blocks',
  four: 'four-patches',
  nine: 'nine-patches',
  rails: 'rails',
  rows: 'sashing between rows',
  border: 'border',
  binding: 'binding',
};
const PLACE: Readonly<Record<LongPiece['place'], string>> = {
  sides: 'the sides',
  ends: 'top and bottom',
  rows: 'sashing between rows',
};
export const counted = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;
const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim();

export const stripCount = (line: CutLine): string => counted(line.strips, 'strip');
export const cutTitle = (
  line: CutLine,
  system: System,
  size: (n: number, s: System) => string = sizeText,
): string => `${stripCount(line)}, ${size(line.stripWidth, system)} wide`;

/** What happens to the strips once they are cut. */
export function cutDetail(line: CutLine, system: System): string {
  const purpose = line.uses.map((u) => PURPOSE[u]).join(' and ');
  if (line.lengths.length > 0) {
    const long = line.lengths.map(
      (l) =>
        `${counted(l.count, 'piece')} ${sizeText(l.length, system)} long for ${PLACE[l.place]}`,
    );
    return `Join end to end, then cut ${long.join(' and ')}`;
  }
  if (line.each === null) {
    const set = line.uses.some((u) => u === 'four' || u === 'nine' || u === 'rails');
    return set ? `Keep long, sew into sets for ${purpose}` : `Join for the ${purpose}`;
  }
  const square = line.each === line.stripWidth;
  const size = square ? sizeText(line.each, system) : areaText(line.stripWidth, line.each, system);
  return `${counted(line.pieces, square ? 'square' : 'piece')} of ${size} for ${purpose}, ${line.perStrip} per strip`;
}

export const setTitle = (s: StripSet): string => `${UNITS[s.kind].name}: ${counted(s.sets, 'set')}`;
export const setDetail = (s: StripSet, system: System): string =>
  `Cut into ${counted(s.segments, 'segment')}, ${sizeText(s.segment, system)} wide`;

/** How the real size differs from the target; null when there was no target. */
export function overText(
  width: number | null,
  height: number | null,
  system: System,
): string | null {
  if (width === null || height === null) return null;
  const part = (n: number, more: string, less: string): string[] =>
    n === 0 ? [] : [`${sizeText(Math.abs(n), system)} ${n > 0 ? more : less}`];
  const parts = [...part(width, 'wider', 'narrower'), ...part(height, 'longer', 'shorter')];
  return parts.length === 0 ? 'Exactly the size you asked for' : `${parts.join(', ')} than asked`;
}

/** The plan as plain text for sharing or printing. */
export function planText(plan: Plan, result: CutPlan): string {
  const { system } = plan;
  const { grid, backing } = result;
  const size = (n: number): string => sizeText(n, system);
  const nameOf = (id: string): string => oneLine(plan.fabrics.find((f) => f.id === id)?.name ?? '');
  const cuts = result.fabrics.flatMap((f) => [
    '',
    oneLine(f.fabric.name),
    ...f.lines.flatMap((l) => [
      `${plan.cut.includes(l.key) ? '[x]' : '[ ]'} ${cutTitle(l, system)}`,
      `    ${cutDetail(l, system)}${l.trimTo === null ? '' : `. Sewn triangle units measure ${size(l.trimTo)}`}`,
    ]),
  ]);
  const sets = result.sets.flatMap((s) => [
    `${setTitle(s)} of ${s.fabrics.map(nameOf).join(', ')}`,
    `    ${setDetail(s, system)}`,
  ]);
  return [
    oneLine(plan.name),
    `${areaText(grid.width, grid.height, system)}, ${grid.across} × ${grid.down} blocks of ${size(plan.block.size)}`,
    `Seam ${size(plan.seamPair / 2)}, fabric ${size(plan.usable)} usable width, ${plan.spare}% spare`,
    '',
    'BUY',
    ...result.fabrics.map((f) => `${oneLine(f.fabric.name)}: ${fabricText(f.buy, system)}`),
    `Backing: ${fabricText(backing.buy, system)} (${counted(backing.panels, 'panel')}, ${size(backing.panelLength)} long)`,
    '',
    'CUT, widest strips first',
    ...cuts.slice(1),
    ...(sets.length > 0 ? ['', 'SEW, THEN CUT', ...sets] : []),
    '',
    'Made with Patchyard. Check one block before cutting everything.',
    '',
  ].join('\n');
}
