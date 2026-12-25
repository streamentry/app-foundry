import { clock, clockAt, length, roughly } from './clock.ts';
import { buildTimeline, type Row } from './timeline.ts';
import { isAct, type Act, type House, type Recital } from './types.ts';
import { NEED_NAMES, itemName, listNames, pieceLine, setupName } from './words.ts';

/** What the papers cannot know by themselves. */
export type PaperStyle = { readonly h24: boolean; readonly dateText: string };

const SIGNS: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
/** Everything a person typed goes through here before it stands in a page. */
const safe = (text: string): string => text.replace(/[&<>"']/g, (c) => SIGNS[c] ?? '');

const page = (title: string, style: string, body: string): string =>
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${safe(title)}</title><style>@page{margin:40px}*{box-sizing:border-box}body{margin:0;color:#111;font-size:12pt;line-height:1.4}${style}</style></head><body>${body}</body></html>`;

/** A photo of everybody is between the stage and the camera. The audience is not told on paper. */
const forAudience = (r: Recital) => r.items.filter((i) => i.kind !== 'photo');

/** For the people in the seats: who plays what, in which order. No times, so that nobody holds them against you. */
export function programmeHtml(r: Recital, { dateText }: PaperStyle): string {
  const rows = forAudience(r).map((item) => {
    if (!isAct(item)) return `<p class="rest">${safe(itemName(item))}</p>`;
    const helper = item.accompanist ? `<br><small>with ${safe(item.accompanist)}</small>` : '';
    return `<div class="act"><div class="piece"><i>${safe(item.piece || 'To be announced')}</i><br><small>${safe(item.composer)}</small></div><div class="who">${safe(listNames(item.performers))}${helper}</div></div>`;
  });
  const under = [dateText, r.venue].filter((s) => s !== '').map(safe);
  return page(
    r.name,
    'body{font-family:Georgia,"Noto Serif",serif}h1{font-size:28pt;font-weight:normal;margin:0 0 4px;text-align:center}.under{text-align:center;margin:0 0 28px}.act{display:flex;justify-content:space-between;gap:24px;padding:7px 0;break-inside:avoid}.who{text-align:right}small{font-size:10pt}.rest{text-align:center;letter-spacing:2px;margin:14px 0;border-top:1px solid #999;border-bottom:1px solid #999;padding:5px 0}',
    `<h1>${safe(r.name)}</h1><p class="under">${under.join('<br>')}</p>${rows.join('')}`,
  );
}

export function programmeText(r: Recital, { dateText }: PaperStyle): string {
  const lines = forAudience(r).map((item) => {
    if (!isAct(item)) return `\n${itemName(item)}\n`;
    const helper = item.accompanist ? `, with ${item.accompanist}` : '';
    return `${listNames(item.performers)}${helper}\n  ${pieceLine(item.piece, item.composer) || 'To be announced'}`;
  });
  return [r.name, dateText, r.venue, '', ...lines].filter((l, i) => i > 2 || l !== '').join('\n');
}

/** The acts that wait while a row is on stage: the next one, past any break. */
const waiting = (rows: readonly Row[], at: number): Act | undefined =>
  rows
    .slice(at + 1)
    .map((row) => row.item)
    .find(isAct);

const everybody = (act: Act): string =>
  listNames([...act.performers, ...(act.accompanist ? [act.accompanist] : [])]);

function ending(r: Recital, house: House, h24: boolean): string {
  const t = buildTimeline(r.items, house);
  const end = clock(clockAt(r.start, t.seconds, 'end'), h24);
  const guessed =
    t.guesses === 0
      ? ''
      : ` (${t.guesses} ${t.guesses === 1 ? 'length is' : 'lengths are'} a guess)`;
  return `Ends ${t.guesses === 0 ? '' : 'about '}${end}, stage changes ${roughly(t.changing)}${guessed}`;
}

/** For the people behind the curtain: when, what stands on stage, what has to be moved before, and who waits. */
export function callSheetHtml(r: Recital, house: House, { h24, dateText }: PaperStyle): string {
  const { rows } = buildTimeline(r.items, house);
  const body = rows.map((row, i) => {
    const { item, change, at, seconds, guessed } = row;
    const time = clock(clockAt(r.start, at, 'start'), h24);
    const next = waiting(rows, i);
    const moved = change.from !== null && change.to !== null && change.from !== change.to;
    const set = moved
      ? `${safe(setupName(house, change.from ?? ''))} to ${safe(setupName(house, change.to ?? ''))}`
      : '';
    const gap = change.seconds === 0 ? '' : length(change.seconds);
    const what = isAct(item)
      ? `<b>${safe(everybody(item))}</b><br>${safe(pieceLine(item.piece, item.composer))}`
      : `<b>${safe(itemName(item))}</b>`;
    const stage = isAct(item)
      ? `${safe(setupName(house, item.setupId))}<br><small>${item.needs.map((n) => NEED_NAMES[n]).join(', ')}</small>`
      : '';
    return `<tr><td class="t">${gap}<br><small>${set}</small></td><td class="t"><b>${time}</b><br><small>${guessed ? 'about ' : ''}${length(seconds)}</small></td><td>${what}</td><td>${stage}</td><td>${next ? safe(everybody(next)) : ''}</td></tr>`;
  });
  const start = `${dateText}, ${clock(r.start, h24)}`;
  return page(
    `${r.name}: call sheet`,
    'body{font-family:Helvetica,Arial,Roboto,sans-serif;font-size:10.5pt}h1{font-size:18pt;margin:0}p{margin:2px 0 10px}table{width:100%;border-collapse:collapse}th{text-align:start;font-size:9pt;border-bottom:2px solid #111;padding:4px}td{vertical-align:top;border-bottom:1px solid #999;padding:6px 4px}tr{break-inside:avoid}thead{display:table-header-group}.t{font-family:Menlo,"Droid Sans Mono",monospace}small{font-size:8.5pt;font-family:Helvetica,Arial,Roboto,sans-serif}',
    `<h1>${safe(r.name)}: call sheet</h1><p>${safe([start, r.venue].filter((s) => s !== '').join(' · '))}<br>${ending(r, house, h24)}. Be in the wings ${house.rules.callAhead} min before your time.</p><table><thead><tr><th>Change before</th><th>On stage</th><th>Who and what</th><th>Setup</th><th>In the wings</th></tr></thead><tbody>${body.join('')}</tbody></table>`,
  );
}

export function callSheetText(r: Recital, house: House, { h24, dateText }: PaperStyle): string {
  const lines = buildTimeline(r.items, house).rows.map(({ item, at, seconds, guessed }) => {
    const time = clock(clockAt(r.start, at, 'start'), h24);
    const long = `${guessed ? 'about ' : ''}${length(seconds)}`;
    if (!isAct(item)) return `${time}  ${itemName(item)} (${long})`;
    const music = pieceLine(item.piece, item.composer);
    const parts = [everybody(item), music, setupName(house, item.setupId)].filter((s) => s !== '');
    return `${time}  ${parts.join(' · ')} (${long})`;
  });
  return [`${r.name}: call sheet`, dateText, '', ...lines, '', `${ending(r, house, h24)}.`].join(
    '\n',
  );
}
