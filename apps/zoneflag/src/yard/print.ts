import { doorChart, PARTS_ON_CHART, type ChartPart, type ChartRow } from './chart.ts';
import { sayDay } from './day.ts';
import { colorOf, face, type Shape } from './face.ts';
import { partTitle, stationOf } from './say.ts';
import { fitBox, GRID, SKETCH, type Size } from './spot.ts';
import type { System } from './tape.ts';
import type { Day, View, Yard } from './types.ts';

/** Pages for the phone's own PDF printer. All sizes are points; every page carries everything it needs in itself. */
export const PAPER: Readonly<Record<System, Size & { readonly margin: number }>> = {
  feet: { w: 612, h: 792, margin: 36 },
  meters: { w: 595, h: 842, margin: 36 },
};

const INK = '#14110C';
export const escape = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Outlines in a box of 20 by 20 around 0,0. */
const OUTLINE: Readonly<Record<Shape, string>> = {
  disc: 'M-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z',
  square: 'M-9 -9H9V9H-9Z',
  diamond: 'M0 -12L12 0L0 12L-12 0Z',
  arch: 'M-9 9V-1A9 9 0 0 1 9 -1V9Z',
  drop: 'M0 -13L8 -4A10 10 0 1 1 -8 -4Z',
};
const plate = (no: number): string => {
  const { fill, on } = colorOf(no);
  return `<path d="${OUTLINE[face(no).shape]}" fill="${fill}" stroke="${INK}" stroke-width="1.2"/><text y="4" text-anchor="middle" font-size="11" font-weight="800" fill="${on}">${no}</text>`;
};
const badge = (no: number, size: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-14 -14 28 28">${plate(no)}</svg>`;

const page = (paper: Size & { margin: number }, css: string, body: string): string =>
  `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${paper.w}pt ${paper.h}pt;margin:${paper.margin}pt}*{box-sizing:border-box}body{margin:0;font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;color:${INK};-webkit-print-color-adjust:exact}h1{margin:0;font-weight:800}p{margin:0}.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${css}</style></head><body>${body}</body></html>`;

const TITLE = 44;
const HEADS = 18;
const PARTS_TITLE = 26;
const FOOT = 30;
/** A buried part takes this share of the height of a station. */
const PART_SHARE = 0.75;

/** The door chart. Rows shrink until everything stands on one page. */
export function chartPage(y: Yard, system: System, today: Day): string {
  const paper = PAPER[system];
  const { rows, parts } = doorChart(y, system);
  const shown = parts.slice(0, PARTS_ON_CHART);
  const fixed = TITLE + HEADS + FOOT + (shown.length > 0 ? PARTS_TITLE : 0);
  const room = paper.h - 2 * paper.margin - fixed;
  const row = Math.min(34, room / Math.max(1, rows.length + PART_SHARE * shown.length));
  const type = Math.min(12, row * 0.68);
  const twoLines = row >= 26;
  const small = twoLines ? type * 0.85 : type * 0.95;

  const station = (r: ChartRow): string => {
    const [name, waters] = [escape(r.name), escape(r.waters)];
    const both = twoLines
      ? `<div class="cut"><b>${name || '&#8212;'}</b></div><div class="cut minor">${waters}</div>`
      : `<div class="cut"><b>${name}</b> ${waters}</div>`;
    return `<tr class="station"><td>${row < 18 ? `<b>${r.no}</b>` : badge(r.no, row * 0.86)}</td><td>${both}</td><td><div class="cut">${r.heads}</div></td><td><div class="cut">${escape(r.runtime)}</div></td></tr>`;
  };
  const buried = (p: ChartPart): string =>
    `<p class="cut buried"><b>${escape(p.title)}</b> ${escape(p.serves)} <span class="minor">${escape(p.where)}</span></p>`;
  const more = parts.length - shown.length;
  const height = fixed + row * (rows.length + PART_SHARE * shown.length);

  return page(
    paper,
    `h1{font-size:22pt;height:${TITLE}pt}table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:${type}pt}th{height:${HEADS}pt;padding:0;text-align:left;font-size:8pt;font-weight:600}tr.station{height:${row}pt}td{height:${row}pt;padding:0 6pt 0 0;border-top:.5pt solid #999;vertical-align:middle;line-height:1.1}td svg{display:block}.minor{font-size:${small}pt;color:#444}h2{margin:0;height:${PARTS_TITLE}pt;padding-top:10pt;font-size:11pt}.buried{height:${row * PART_SHARE}pt;font-size:${Math.min(10, type)}pt;line-height:${row * PART_SHARE}pt}.foot{height:${FOOT}pt;padding-top:8pt;font-size:8pt;color:#444}`,
    `<main data-height="${height.toFixed(1)}"><h1>Sprinkler stations</h1><table><colgroup><col style="width:${Math.max(24, row)}pt"><col><col style="width:28%"><col style="width:24%"></colgroup><tr><th></th><th>Waters</th><th>Heads</th><th>Run time</th></tr>${rows.map(station).join('')}</table>${shown.length > 0 ? `<h2>Buried parts</h2>${shown.map(buried).join('')}` : ''}<p class="foot">Made with Zoneflag, ${escape(sayDay(today))}, from the owner's own notes.${more > 0 ? ` ${more} more in the app.` : ''}</p></main>`,
  );
}

/** A picture that is wider than high is printed across. */
export function viewPaper(view: View, system: System): Size & { readonly margin: number } {
  const { w, h, margin } = PAPER[system];
  const size = view.picture ?? SKETCH;
  return size.w > size.h ? { w: h, h: w, margin } : { w, h, margin };
}

const squares = ({ w, h }: Size): string => {
  const step = w / 12;
  const line = (d: string): string => `<path d="${d}" stroke="#CCC" stroke-width=".5"/>`;
  const across = Array.from({ length: 13 }, (_, i) => line(`M${i * step} 0V${h}`));
  const down = Array.from({ length: Math.floor(h / step) + 1 }, (_, i) =>
    line(`M0 ${i * step}H${w}`),
  );
  return `<rect width="${w}" height="${h}" fill="#FFF"/>${across.join('')}${down.join('')}`;
};

const LEGEND_LINE = 12;
const LEGEND_COLUMNS = 4;

/** One picture with its flags. `photo` is a data address, or null for a sketch or a picture that has gone missing. */
export function viewPage(
  y: Yard,
  view: View,
  photo: string | null,
  system: System,
  today: Day,
): string {
  const paper = viewPaper(view, system);
  const heads = y.heads.filter((h) => h.at.view === view.id);
  const parts = y.parts.filter((p) => p.at?.view === view.id);
  const stations = y.stations.filter((s) => heads.some((h) => h.station === s.id));
  const legend = Math.ceil(stations.length / LEGEND_COLUMNS) * LEGEND_LINE;
  const hole = {
    w: paper.w - 2 * paper.margin,
    h: paper.h - 2 * paper.margin - TITLE - legend - FOOT,
  };
  const { w, h } = fitBox(view.picture ?? SKETCH, hole);
  const spot = (u: number, v: number): string =>
    `translate(${((u / GRID) * w).toFixed(2)} ${((v / GRID) * h).toFixed(2)})`;

  const flags = heads.map((one) => {
    const no = stationOf(y, one.station)?.no ?? 0;
    const hurt =
      one.trouble === null ? '' : '<circle cx="7" cy="-25" r="4" fill="#A2280F" stroke="#FFF"/>';
    return `<g data-flag="${escape(one.id)}" transform="${spot(one.at.u, one.at.v)}"><path d="M0 0V-10" stroke="${INK}" stroke-width="1.5"/><g transform="translate(0 -17) scale(.7)">${plate(no)}</g>${hurt}</g>`;
  });
  const plates = parts.map((p) => {
    const at = p.at === null ? '' : spot(p.at.u, p.at.v);
    return `<g data-part="${escape(p.id)}" transform="${at}"><rect x="-6" y="-6" width="12" height="12" fill="${INK}" stroke="#FFF"/><text x="9" y="4" font-size="9" font-weight="700" fill="${INK}" stroke="#FFF" stroke-width="2.5" paint-order="stroke">${escape(partTitle(p))}</text></g>`;
  });
  const back =
    photo === null
      ? squares({ w, h })
      : `<image href="${escape(photo)}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
  const names = stations.map(
    (s) => `<div class="cut"><b>${s.no}</b> ${escape(s.name || s.waters)}</div>`,
  );
  return page(
    paper,
    `h1{font-size:20pt;height:${TITLE}pt}svg{display:block}.legend{display:grid;grid-template-columns:repeat(${LEGEND_COLUMNS},1fr);column-gap:8pt;font-size:8.5pt;line-height:${LEGEND_LINE}pt;height:${legend}pt}.foot{height:${FOOT}pt;padding-top:8pt;font-size:8pt;color:#444}`,
    `<h1 class="cut">${escape(view.name)}</h1><svg xmlns="http://www.w3.org/2000/svg" data-box="${w} ${h}" width="${w}pt" height="${h}pt" viewBox="0 0 ${w} ${h}">${back}${plates.join('')}${flags.join('')}</svg><div class="legend">${names.join('')}</div><p class="foot">Made with Zoneflag, ${escape(sayDay(today))}. A photo is not to scale.</p>`,
  );
}
