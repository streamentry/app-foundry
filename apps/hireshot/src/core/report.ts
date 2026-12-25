import { saySum } from './coin.ts';
import type { Hire, Shot, Skip, View } from './hire.ts';
import { sayProgress } from './pairs.ts';
import { sayFullStamp } from './time.ts';
import { SKIP_WORDS } from './words.ts';

/** Printed at the foot of every report. The app records; it does not vouch. */
export const DISCLAIMER =
  "These pictures and times are the user's own record from this phone. They have not been independently verified.";

type Frame = { readonly file: string | null; readonly text: string; readonly reading: string };
type ReportPair = {
  readonly name: string;
  readonly out: Frame;
  readonly back: Frame;
  readonly damage: string | null;
  readonly changed: string | null;
  /** Said when the outgoing side was changed after the walk-round had been finished once. */
  readonly late: string;
};
export type Report = {
  readonly title: string;
  readonly facts: readonly (readonly [string, string])[];
  readonly pairs: readonly ReportPair[];
  readonly foot: string;
};

export const saySkip = ({ reason, note }: Skip): string =>
  reason === 'other' ? note : `${SKIP_WORDS[reason]}${note === '' ? '' : ` (${note})`}`;

export const sayLate = (at: number): string =>
  `Outgoing side changed ${sayFullStamp(at)}, after the walk-round was finished`;

const frame = (shot: Shot | null, reading: string, none: string): Frame => ({
  file: shot?.file ?? null,
  text: shot === null ? none : sayFullStamp(shot.at),
  reading,
});
const pair = (v: View): ReportPair => ({
  name: v.name,
  out: frame(v.out, v.outReading, 'Not taken yet'),
  back: frame(
    v.back,
    v.backReading,
    v.skip === null ? 'Not taken yet' : `Skipped: ${saySkip(v.skip)}`,
  ),
  damage: v.damage,
  changed: v.changed,
  late: v.lateAt === null ? '' : sayLate(v.lateAt),
});

/** A walk-round or a return that was finished, and whether it was opened again after that. */
const sayFinished = (first: number | null, last: number | null): string => {
  if (first === null) return '';
  const again = last === null ? ', reopened' : `, reopened, finished again ${sayFullStamp(last)}`;
  return `${sayFullStamp(first)}${last === first ? '' : again}`;
};

function depositWords({ deposit, settled }: Hire): string {
  if (deposit === null) return '';
  const whole = saySum(deposit);
  if (settled === null) return `${whole}, open`;
  if (settled.kind === 'kept') return `${whole}, kept by the hire firm`;
  return `${whole}, refunded ${saySum({ ...deposit, minor: settled.minor })}`;
}

export function reportOf(hire: Hire, now: number): Report {
  const walk = sayFinished(hire.outFirstAt, hire.outDoneAt);
  const facts: readonly (readonly [string, string])[] = [
    ['From', hire.firm],
    ['Agreement', hire.agreement],
    ['Out', sayFullStamp(hire.outAt)],
    ['Due back', hire.dueAt === null ? '' : sayFullStamp(hire.dueAt)],
    ['Walk-round', walk === '' ? '' : `Finished ${walk}`],
    ['Returned', sayFinished(hire.backFirstAt, hire.backAt)],
    ['Views', sayProgress(hire)],
    ['Deposit', depositWords(hire)],
    ['Note', hire.note],
  ];
  return {
    title: hire.thing,
    facts: facts.filter(([, value]) => value !== ''),
    pairs: hire.views.map(pair),
    foot: `Made on this phone on ${sayFullStamp(now)}. All times are the phone's own; the offset in brackets is the one of that day, in the time zone the phone is set to now.`,
  };
}

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const esc = (words: string): string => words.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? '');

const STYLE = `@page{size:A4;margin:14mm}*{box-sizing:border-box}
body{font:11pt -apple-system,Roboto,sans-serif;color:#16181a;margin:0}
h1{font-size:24pt;margin:0 0 4mm}dl{display:grid;grid-template-columns:28mm 1fr;gap:1mm 4mm;margin:0 0 8mm}
dt{color:#51565a}dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
section{break-inside:avoid;page-break-inside:avoid;margin:0 0 7mm}h2{font-size:13pt;margin:0 0 2mm}
.pair{display:flex;gap:1mm}figure{flex:1 1 0;margin:0;min-width:0}
.box{height:88mm;display:flex;align-items:center;justify-content:center;background:#eceeee;color:#51565a}
.box img{max-width:100%;max-height:88mm}figcaption{font-size:9.5pt;margin-top:1mm;border-top:1mm solid}
.out figcaption{border-color:#0b5c7a}.back figcaption{border-color:#b4380f}
p{margin:1mm 0 0;overflow-wrap:anywhere}footer{border-top:.3mm solid #767c80;padding-top:2mm;font-size:9.5pt;color:#51565a}`;

const PICTURE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
function figure(side: 'out' | 'back', { file, text, reading }: Frame, pictures: Pictures): string {
  const data = file === null ? undefined : pictures.get(file);
  const taken = !text.startsWith('Skipped') && text !== 'Not taken yet';
  const shown =
    data !== undefined && PICTURE.test(data)
      ? `<img src="${data}" alt="">`
      : taken
        ? 'Picture not on this phone'
        : '';
  const said = reading === '' ? '' : `<br>Reading: ${esc(reading)}`;
  const word = side === 'out' ? 'Out' : 'Back';
  return `<figure class="${side}"><div class="box">${shown}</div><figcaption><b>${word}</b> ${esc(text)}${said}</figcaption></figure>`;
}
type Pictures = ReadonlyMap<string, string>;
const mark = (word: string, note: string | null): string =>
  note === null ? '' : `<p><b>${word}</b>${note === '' ? '' : `: ${esc(note)}`}</p>`;

/** The page that the phone turns into a PDF. `pictures` leads from a file to its data; everything typed is escaped. */
export function reportHtml({ title, facts, pairs, foot }: Report, pictures: Pictures): string {
  const list = facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
  const body = pairs
    .map(
      (p) =>
        `<section><h2>${esc(p.name)}</h2><div class="pair">${figure('out', p.out, pictures)}${figure('back', p.back, pictures)}</div>${mark('Damaged before pick-up', p.damage)}${mark('Changed', p.changed)}${p.late === '' ? '' : `<p>${esc(p.late)}.</p>`}</section>`,
    )
    .join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body><h1>${esc(title)}</h1><dl>${list}</dl>${body}<footer><p>${DISCLAIMER}</p><p>${esc(foot)}</p></footer></body></html>`;
}
