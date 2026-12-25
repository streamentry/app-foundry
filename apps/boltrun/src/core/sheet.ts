import { writeLength, writeOrder } from './grain.ts';
import {
  compare,
  typicalCount,
  type GoodEstimate,
  type Job,
  type NumberedSpot,
  type Piece,
} from './job.ts';
import type { Run, Spot } from './layout.ts';
import { writeMoney } from './money.ts';
import { linesOf } from './rollview.ts';
import type { Patch } from './welt.ts';

/** The cut sheet: what goes to the cutting table, as rows, as text and as a page to print. */
export type SheetRow = {
  readonly number: number;
  readonly name: string;
  readonly size: string;
  readonly start: string;
  readonly left: string;
  readonly note: string;
};

export const HONEST =
  'Worked out by rule and not proven to be the shortest layout. Rectangles only, and no pattern is carried on across seams. Check it against the cloth before you cut.';

/** Where the tops of the pieces point. Only a piece that lies otherwise than the rest needs to say so itself. */
export const TOPS: Readonly<Record<Run, string>> = {
  up: 'Tops point to the cut end',
  railroad: 'Tops point to the left edge',
};
export const turnNote = (spot: Spot, run: Run): string => {
  if (spot.turned === (run === 'railroad')) return '';
  return spot.turned ? 'Turned: top to the left edge' : 'Turned: top to the cut end';
};

export function whyHere(spot: NumberedSpot, run: Run): string {
  const reason = {
    centre: 'Motif in the middle',
    line: spot.turned ? 'Top edge on a repeat line across' : 'Top edge on a repeat line',
    set: 'Same part of the pattern as the rest of its set',
    free: '',
  }[spot.hold];
  return [turnNote(spot, run), reason].filter((t) => t !== '').join('. ');
}

export const pieceNames = (job: Job): ReadonlyMap<string, Piece> =>
  new Map(job.pieces.map((p) => [p.id, p]));
export const nameOfSpot = (spot: { readonly copy: number }, piece: Piece): string =>
  piece.qty === 1 ? piece.name : `${piece.name} ${spot.copy} of ${piece.qty}`;

export function sheetRows(job: Job, { spots, run }: GoodEstimate): SheetRow[] {
  const pieces = pieceNames(job);
  const say = (grains: number): string => writeLength(grains, job.ruler);
  return spots.flatMap((s) => {
    const piece = pieces.get(s.cutId);
    if (!piece) return [];
    return {
      number: s.number,
      name: nameOfSpot(s, piece),
      size: `${say(s.w)} × ${say(s.h)}`,
      start: say(s.y),
      left: say(s.x),
      note: whyHere(s, run),
    };
  });
}

/** "3 bias strips, 12 in × 40 in of cloth, 27 in from the cut end, 40 in from the left edge" */
export function weltPlace({ ruler }: Job, { x, y, w, h, bias, strips }: Patch): string {
  const say = (grains: number): string => writeLength(grains, ruler);
  const kind = `${bias ? 'bias' : 'straight'} ${strips.length === 1 ? 'strip' : 'strips'}`;
  return `${strips.length} ${kind}, ${say(w)} × ${say(h)} of cloth, ${say(y)} from the cut end, ${say(x)} from the left edge`;
}

function facts(job: Job, e: GoodEstimate): string[] {
  const { fabric, ruler, welt } = job;
  const say = (grains: number): string => writeLength(grains, ruler);
  const { price } = fabric;
  const per = price?.per === 'yard' ? 'a yard' : 'a meter';
  const typical = typicalCount(job);
  const strips = e.welt.patches.reduce((n, p) => n + p.strips.length, 0);
  const lines = [
    `Order: ${writeOrder(e.order, ruler)}${fabric.name.trim() ? ` of ${fabric.name.trim()}` : ''}`,
    price && e.cost !== null
      ? `Fabric: ${writeMoney(e.cost, price.currency)} at ${writeMoney(price.minor, price.currency)} ${per}`
      : '',
    `Roll: ${say(fabric.width)} wide, ${e.run === 'up' ? 'pieces up the roll' : 'railroaded'}${fabric.oneWay ? ', one way' : ''}`,
    TOPS[e.run],
    fabric.repeatV + fabric.repeatH > 0
      ? `Repeat: ${say(fabric.repeatV)} along, ${say(fabric.repeatH)} across${fabric.halfDrop ? ', half drop' : ''}`
      : '',
    `Pieces end at ${say(e.end)}${job.seam > 0 ? `, seam allowance of ${say(job.seam)} on every edge included` : ''}`,
    welt.length > 0
      ? `Welt: ${say(welt.length)} from ${strips} ${welt.bias ? 'bias' : 'straight'} ${strips === 1 ? 'strip' : 'strips'}, ${say(welt.strip)} wide`
      : '',
    ...e.welt.patches.map((p) => `Welt: ${weltPlace(job, p)}`),
    e.welt.extra > 0 ? `Welt takes ${say(e.welt.extra)} after the last piece` : '',
    e.spare > 0 ? `One spare repeat: ${say(e.spare)}` : '',
    job.waste > 0 ? `Extra for waste: ${job.waste}%` : '',
    typical > 0
      ? `${typical} ${typical === 1 ? 'size is' : 'sizes are'} typical, not measured. Measure before ordering.`
      : '',
  ];
  return lines.filter((l) => l !== '');
}

const ready = (job: Job): GoodEstimate | null => {
  const { chosen } = compare(job);
  return chosen.ok && chosen.order > 0 ? chosen : null;
};

export function sheetText(job: Job): string | null {
  const e = ready(job);
  if (!e) return null;
  const rows = sheetRows(job, e).map(
    (r) =>
      `${r.number}. ${r.name}: ${r.size}, from ${r.start}, ${r.left} from the left edge${r.note ? ` (${r.note.toLowerCase()})` : ''}`,
  );
  const parts = [
    [job.name, ...facts(job, e)],
    rows.length > 0 ? ['Cutting order, from the cut end', ...rows] : [],
    [HONEST],
  ];
  return parts
    .filter((p) => p.length > 0)
    .map((p) => p.join('\n'))
    .join('\n\n');
}

const MARKS: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const plain = (text: string): string => text.replace(/[&<>"']/g, (c) => MARKS[c] ?? '');

/** A window on the drawn roll is this many times as long as the roll is wide; two of them stand side by side on a page. */
const WINDOW = 2.6;

/**
 * The roll on paper, cut into windows from the cut end on, so that numbers can be read at any length. A piece that runs over the edge
 * of a window goes on in the next one and has its number in both. A tenth of a millimeter is one unit.
 */
function drawing(job: Job, e: GoodEstimate): string {
  const u = (grains: number): number => Math.round(grains / 16);
  const { fabric, ruler } = job;
  const end = e.end + e.welt.extra;
  const each = Math.ceil(fabric.width * WINDOW);
  const letters = u(fabric.width) / 22;
  const stroke = Math.max(1, Math.round(u(fabric.width) / 400));
  const box = (kind: string, b: { x: number; y: number; w: number; h: number }): string =>
    `<rect class="${kind}" x="${u(b.x)}" y="${u(b.y)}" width="${u(b.w)}" height="${u(b.h)}"/>`;
  const all = linesOf(fabric, end) ?? [];
  const windows: string[] = [];
  for (let from = 0; from < end; from += each) {
    const to = Math.min(end, from + each);
    const here = (b: { y: number; h: number }): boolean => b.y < to && b.y + b.h > from;
    const lines = all
      .filter((l) => l.y >= from && l.y <= to)
      .map((l) => `<path class="repeat" d="M${u(l.x)} ${u(l.y)}h${u(l.w)}"/>`);
    const pieces = e.spots.filter(here).map((s) => {
      const middle = (Math.max(from, s.y) + Math.min(to, s.y + s.h)) / 2;
      return `${box('piece', s)}<text x="${u(s.x + s.w / 2)}" y="${Math.round(u(middle) + letters / 3)}" font-size="${Math.round(letters)}">${s.number}</text>`;
    });
    const welt = e.welt.patches.filter(here).map((p) => box('welt', p));
    windows.push(
      `<figure><figcaption>${writeLength(from, ruler)} to ${writeLength(to, ruler)}</figcaption><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${u(from)} ${u(fabric.width)} ${u(to) - u(from)}" stroke-width="${stroke}">${box('roll', { x: 0, y: 0, w: fabric.width, h: end })}${lines.join('')}${welt.join('')}${pieces.join('')}</svg></figure>`,
    );
  }
  return `<div class="windows">${windows.join('')}</div>`;
}

const STYLE = `body{font:12px/1.45 -apple-system,Roboto,sans-serif;color:#13212c;margin:28px}
h1{font-size:22px;margin:0 0 6px}p{margin:0 0 3px}table{border-collapse:collapse;width:100%;margin:14px 0}
th,td{text-align:start;padding:5px 8px 5px 0;border-bottom:1px solid #b9c4cb;vertical-align:top}
tr{page-break-inside:avoid}.note{margin:10px 0}.small{color:#4a5a66;margin-top:12px}
.windows{margin:14px 0}figure{display:inline-block;vertical-align:top;width:47%;margin:0 2% 12px 0;page-break-inside:avoid}
figcaption{margin-bottom:4px;color:#4a5a66}svg{display:block;width:100%;height:auto}
.roll{fill:#fff;stroke:#13212c}.piece{fill:#e4edf2;stroke:#13212c}.welt{fill:#f6e7b4;stroke:#13212c;stroke-dasharray:12 8}
.repeat{stroke:#7b8d99;fill:none;stroke-dasharray:20 14}text{text-anchor:middle;stroke:none;fill:#13212c}`;

/** Fetches nothing: no scripts, no pictures, no fonts. Every word the owner typed is escaped. */
export function sheetHtml(job: Job): string | null {
  const e = ready(job);
  if (!e) return null;
  const head = [
    'No.',
    'Piece',
    'Across × along',
    'From the cut end',
    'From the left edge',
    'Place',
  ];
  const rows = sheetRows(job, e).map(
    (r) =>
      `<tr class="row">${[String(r.number), r.name, r.size, r.start, r.left, r.note].map((c) => `<td>${plain(c)}</td>`).join('')}</tr>`,
  );
  const note = job.note.trim()
    ? `<p class="note">${plain(job.note.trim()).replaceAll('\n', '<br>')}</p>`
    : '';
  const table =
    rows.length > 0
      ? `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
      : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${plain(job.name)}</title><style>${STYLE}</style></head><body><h1>${plain(job.name)}</h1>${facts(
    job,
    e,
  )
    .map((f) => `<p>${plain(f)}</p>`)
    .join('')}${note}${drawing(job, e)}${table}<p class="small">${HONEST}</p></body></html>`;
}
