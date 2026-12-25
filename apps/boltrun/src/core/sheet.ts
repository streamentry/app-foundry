import { writeLength, writeOrder } from './grain.ts';
import {
  compare,
  typicalCount,
  type GoodEstimate,
  type Job,
  type NumberedSpot,
  type Piece,
} from './job.ts';
import { writeMoney } from './money.ts';
import { linesOf } from './rollview.ts';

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
  'Worked out by rule and not proven to be the shortest layout. Rectangles only. Check it against the cloth before you cut.';

export function whyHere(spot: NumberedSpot, piece: Piece): string {
  const turned = spot.turned ? 'Turned sideways' : '';
  const reason = {
    centre: 'Motif in the middle',
    line: spot.turned ? 'Top edge on a repeat line across' : 'Top edge on a repeat line',
    set: `Same part of the pattern as ${piece.name} 1`,
    free: '',
  }[spot.hold];
  return [reason, turned].filter((t) => t !== '').join('. ');
}

export const pieceNames = (job: Job): ReadonlyMap<string, Piece> =>
  new Map(job.pieces.map((p) => [p.id, p]));
export const nameOfSpot = (spot: { readonly copy: number }, piece: Piece): string =>
  piece.qty === 1 ? piece.name : `${piece.name} ${spot.copy} of ${piece.qty}`;

export function sheetRows(job: Job, { spots }: GoodEstimate): SheetRow[] {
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
      note: whyHere(s, piece),
    };
  });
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
    fabric.repeatV + fabric.repeatH > 0
      ? `Repeat: ${say(fabric.repeatV)} along, ${say(fabric.repeatH)} across${fabric.halfDrop ? ', half drop' : ''}`
      : '',
    `Pieces end at ${say(e.end)}${job.seam > 0 ? `, seam allowance of ${say(job.seam)} on every edge included` : ''}`,
    welt.length > 0
      ? `Welt: ${say(welt.length)} from ${strips} ${welt.bias ? 'bias' : 'straight'} ${strips === 1 ? 'strip' : 'strips'}, ${say(welt.strip)} wide`
      : '',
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

/** The roll on paper: a tenth of a millimeter in the drawing is one unit, the cut end is on top. */
function drawing(job: Job, e: GoodEstimate): string {
  const u = (grains: number): number => Math.round(grains / 16);
  const { fabric } = job;
  const end = e.end + e.welt.extra;
  const text = u(fabric.width) / 32;
  const box = (kind: string, b: { x: number; y: number; w: number; h: number }): string =>
    `<rect class="${kind}" x="${u(b.x)}" y="${u(b.y)}" width="${u(b.w)}" height="${u(b.h)}"/>`;
  const lines = (linesOf(fabric, end) ?? []).map(
    (l) => `<path class="repeat" d="M${u(l.x)} ${u(l.y)}h${u(l.w)}"/>`,
  );
  const pieces = e.spots.map(
    (s) =>
      `${box('piece', s)}<text x="${u(s.x + s.w / 2)}" y="${u(s.y + s.h / 2) + Math.round(text / 3)}" font-size="${Math.round(text)}">${s.number}</text>`,
  );
  const stroke = Math.max(1, Math.round(u(fabric.width) / 500));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-stroke} ${-stroke} ${u(fabric.width) + 2 * stroke} ${u(end) + 2 * stroke}" stroke-width="${stroke}">${box('roll', { x: 0, y: 0, w: fabric.width, h: end })}${lines.join('')}${e.welt.patches.map((p) => box('welt', p)).join('')}${pieces.join('')}</svg>`;
}

const STYLE = `body{font:12px/1.45 -apple-system,Roboto,sans-serif;color:#13212c;margin:28px}
h1{font-size:22px;margin:0 0 6px}p{margin:0 0 3px}table{border-collapse:collapse;width:100%;margin:14px 0}
th,td{text-align:start;padding:5px 8px 5px 0;border-bottom:1px solid #b9c4cb;vertical-align:top}
tr{page-break-inside:avoid}.note{margin:10px 0}.small{color:#4a5a66;margin-top:12px}
svg{display:block;max-width:100%;max-height:230mm;margin:14px auto;page-break-inside:avoid}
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
