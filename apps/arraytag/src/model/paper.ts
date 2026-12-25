import { keyOf, modulesOf, stringIndex, type OnString } from './board.ts';
import { inOrder } from './csv.ts';
import { countJob } from './checks.ts';
import { sayDay } from './days.ts';
import type { Day, Face, Job } from './types.ts';
import { count, GEAR, open, REASON, tail } from './words.ts';

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);

/** Black on white with outlines, so that it survives a cheap printer and a photocopy. */
const STYLE = `
@page { margin: 14mm 12mm; }
body { font: 11px -apple-system, Roboto, Helvetica, sans-serif; color: #10262f; }
h1 { font-size: 22px; margin: 0; } h2 { font-size: 14px; margin: 18px 0 6px; break-after: avoid; }
.top { border-bottom: 2px solid #10262f; padding-bottom: 8px; } .open { border: 2px solid #10262f; padding: 6px 8px; font-weight: 700; }
code, .roof td { font-family: ui-monospace, Menlo, monospace; }
table { border-collapse: collapse; } .list { width: 100%; } .list th, .list td { text-align: left; border-bottom: 1px solid #b9c8ce; padding: 3px 6px 3px 0; vertical-align: top; }
.list thead { display: table-header-group; } tr, .roof { break-inside: avoid; }
.roof { direction: ltr; border-collapse: separate; border-spacing: 2px; } .roof td { border: 1.5px solid #10262f; text-align: center; padding: 0; line-height: 1.25; }
.roof td.none { border: 0; } .roof td.empty { border-style: dashed; } .roof th { font-weight: 400; color: #4b626c; padding: 2px 4px; }
.small { color: #4b626c; }`;

const ROOM = { width: 490, height: 600 } as const;

function drawn(face: Face, strings: ReadonlyMap<string, OnString>): string {
  // A Letter page is 612 by 792 units with its margins. The drawing with its heading has to fit on one.
  const tall = face.lay === 'portrait' ? 1.35 : 0.7;
  const across = Math.min(64, Math.floor(ROOM.width / face.cols), ROOM.height / face.rows / tall);
  const [width, height] = [across, across * tall];
  const print = Math.max(5, Math.min(11, across / 3.4));
  const columns = Array.from({ length: face.cols }, (_, c) => `<th>${c + 1}</th>`).join('');
  const rows = Array.from({ length: face.rows }, (_, row) => {
    const panes = Array.from({ length: face.cols }, (_, col) => {
      const spot = face.spots[row * face.cols + col];
      if (spot === undefined || spot.off) return '<td class="none"></td>';
      const on = strings.get(keyOf(face.id, { row, col }));
      const wired = on === undefined ? '' : `<b>${esc(on.strand.label)}${on.pos}</b><br>`;
      return `<td${spot.serial === '' ? ' class="empty"' : ''}>${wired}${esc(tail(spot.serial))}</td>`;
    }).join('');
    return `<tr style="height:${Math.floor(height)}px"><th>${row + 1}</th>${panes}</tr>`;
  }).join('');
  return `<h2>${esc(face.name)}</h2><table class="roof" style="table-layout:fixed;font-size:${print.toFixed(1)}px;width:${Math.round(face.cols * width) + 24}px"><tr><th style="width:24px"></th>${columns}</tr>${rows}</table>`;
}

function table(head: readonly string[], rows: readonly (readonly string[])[]): string {
  const line = (tag: string, cells: readonly string[]): string =>
    `<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
  return `<table class="list"><thead>${line('th', head)}</thead>${rows.map((r) => line('td', r)).join('')}</table>`;
}

/** The map as a page to print: every face drawn, every serial listed. Everything that was typed is escaped. */
export function jobPaper(job: Job, { company, today }: { company: string; today: Day }): string {
  const strings = stringIndex(job);
  const { modules, mapped } = countJob(job);
  const still = open(job);
  const code = (s: string): string => (s === '' ? 'none' : `<code>${esc(s)}</code>`);
  const placed = inOrder(job).map(({ key, face, place, spot }) => {
    const on = strings.get(key);
    return {
      cells: [
        on === undefined ? '' : `${esc(on.strand.label)}${on.pos}`,
        esc(face.name),
        String(place.row + 1),
        String(place.col + 1),
      ],
      spot,
    };
  });
  const swaps = placed.flatMap(({ cells, spot }) =>
    spot.swaps.map((s) => [
      sayDay(s.day),
      ...cells,
      code(s.old),
      code(s.fresh),
      esc([REASON[s.reason], s.note].filter((t) => t !== '').join(': ')),
    ]),
  );
  const parts = [
    `<div class="top">${company.trim() === '' ? '' : `<div>${esc(company)}</div>`}<h1>${esc(job.name)}</h1>
<div>${[esc(job.ref), sayDay(job.day), `${mapped} of ${count(modules, 'module')} mapped`].filter((t) => t !== '').join(' · ')}</div>
${job.note.trim() === '' ? '' : `<div>${esc(job.note)}</div>`}</div>`,
    still === '' ? '' : `<p class="open">Still open: ${esc(still)}</p>`,
    ...job.faces.map((f) => drawn(f, strings)),
    modulesOf(job).length === 0
      ? ''
      : `<h2>Modules</h2>${table(
          ['String', 'Face', 'Row', 'Column', 'Serial', 'Note'],
          placed.map(({ cells, spot }) => [...cells, code(spot.serial), esc(spot.note)]),
        )}`,
    swaps.length === 0
      ? ''
      : `<h2>Replaced</h2>${table(['Day', 'String', 'Face', 'Row', 'Column', 'Was', 'Now', 'Reason'], swaps)}`,
    job.gear.length === 0
      ? ''
      : `<h2>Equipment</h2>${table(
          ['Type', 'Make', 'Model', 'Serial'],
          job.gear.map((g) => [GEAR[g.kind], esc(g.make), esc(g.model), code(g.serial)]),
        )}`,
    `<p class="small">Letter and number: string and position. Below: the last four signs of the serial. Rows and columns are counted from the top left of each drawing. Serials as recorded by the installer; not a test or inspection report. Printed ${sayDay(today)}.</p>`,
  ];
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(job.name)}</title><style>${STYLE}</style></head><body>${parts.join('\n')}</body></html>`;
}
