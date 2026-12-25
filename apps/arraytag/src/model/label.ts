import { faceOf, keyOf, modulesOf } from './board.ts';
import { batchOf, neighbours, oddIn, type Odd } from './pattern.ts';
import { MOST, SHORTEST_SERIAL, type Job, type Place } from './types.ts';

export type Unreadable = 'blank' | 'short' | 'long' | 'marks' | 'link' | 'product';
export type Label = { ok: true; serial: string } | { ok: false; why: Unreadable };

/** Codes of a product, printed alike on every box of it. */
const PRODUCT = new Set(['ean13', 'ean8', 'upc_a', 'upc_e']);
const LINK = /^(?:https?:\/\/|www\.)/i;
const IN_LINK = /[?&](?:sn|serial|serialno|serial_no|serialnumber|serial_number)=([^&#]+)/i;
/** GS1 puts the serial behind "21", in a link as a path and in a DataMatrix behind the product number. */
const GS1_LINK = /\/01\/\d{8,14}(?:\/[^/]+\/[^/]+)*?\/21\/([^/?#]+)/;
// eslint-disable-next-line no-control-regex -- GS1 separates its fields with the control character 29.
const GS1_DATA = /^(?:\x1d|\][dCQ]\d\x1d?)01\d{14}21([^\x1d]+)/;

function insideOf(raw: string): string | null {
  const data = GS1_DATA.exec(raw)?.[1];
  if (data !== undefined) return data;
  if (!LINK.test(raw)) return raw;
  const found = (IN_LINK.exec(raw) ?? GS1_LINK.exec(raw))?.[1];
  try {
    return found === undefined ? null : decodeURIComponent(found);
  } catch {
    return null;
  }
}

/** Blanks, control characters, and marks that take no room, such as a zero-width space. */
// eslint-disable-next-line no-control-regex -- these are what is being removed.
const UNSEEN = /[\s\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;

/** Turns what was scanned or typed into a serial, or says why it is none. `type` is the kind of barcode, if it was one. */
export function readLabel(raw: string, type?: string): Label {
  if (type !== undefined && PRODUCT.has(type)) return { ok: false, why: 'product' };
  const inner = insideOf(raw.trim());
  if (inner === null) return { ok: false, why: 'link' };
  const serial = inner.normalize('NFKC').replace(UNSEEN, '').toUpperCase();
  if (serial === '') return { ok: false, why: 'blank' };
  // Checked again: a blank inside, or a link in a link, may have hidden it. A stored serial has to pass this too.
  if (LINK.test(serial)) return { ok: false, why: 'link' };
  if (!/^[A-Z0-9][A-Z0-9./_+-]*$/.test(serial)) return { ok: false, why: 'marks' };
  if (serial.length < SHORTEST_SERIAL) return { ok: false, why: 'short' };
  if (serial.length > MOST.serial) return { ok: false, why: 'long' };
  return { ok: true, serial };
}

export type Doubt =
  | { readonly kind: 'twin'; readonly key: string }
  | { readonly kind: 'odd'; readonly odd: Odd }
  /** The serial is on another job, called this. */
  | { readonly kind: 'elsewhere'; readonly job: string }
  /** It is only the beginning that the neighbours share. */
  | { readonly kind: 'stem' };
export type Verdict =
  | { readonly kind: 'take'; readonly serial: string }
  | { readonly kind: 'ask'; readonly serial: string; readonly why: Doubt }
  | { readonly kind: 'refuse'; readonly why: Unreadable };

/** Looks at a label before it lands on a place. What is on that place now does not count against it. */
export function judge(
  job: Job,
  faceId: string,
  place: Place,
  raw: string,
  type?: string,
  others: readonly Job[] = [],
): Verdict {
  const label = readLabel(raw, type);
  if (!label.ok) return { kind: 'refuse', why: label.why };
  const { serial } = label;
  const key = keyOf(faceId, place);
  const twin = modulesOf(job).find((m) => m.key !== key && m.spot.serial === serial);
  if (twin) return { kind: 'ask', serial, why: { kind: 'twin', key: twin.key } };
  const elsewhere = others.find(
    (o) => o.id !== job.id && !o.sample && modulesOf(o).some((m) => m.spot.serial === serial),
  );
  if (elsewhere) return { kind: 'ask', serial, why: { kind: 'elsewhere', job: elsewhere.name } };
  const face = faceOf(job, faceId);
  const near = face === undefined ? [] : neighbours(job, face).filter((m) => m.key !== key);
  const odd = oddIn(batchOf(near.map((m) => m.spot.serial)), serial, false);
  return odd === null
    ? { kind: 'take', serial }
    : { kind: 'ask', serial, why: { kind: 'odd', odd } };
}

/** The same for the field, where `start` was filled in already. A second tap on the button must not land that alone. */
export function judgeTyped(
  job: Job,
  faceId: string,
  place: Place,
  typed: string | null,
  start: string,
  others: readonly Job[] = [],
): Verdict {
  const raw = typed ?? start;
  const label = readLabel(raw);
  return label.ok && label.serial === start
    ? { kind: 'ask', serial: start, why: { kind: 'stem' } }
    : judge(job, faceId, place, raw, undefined, others);
}

/** A camera reports the same label many times a second, and two labels in one picture take turns. */
export type Sighting = { readonly seen: Map<string, number> };
export const newSighting = (): Sighting => ({ seen: new Map() });
const AWAY_MS = 2500;

/** True when this label was dealt with already and has not been out of the picture since. Remembers the sighting. */
export function sameLabel(sighting: Sighting, raw: string, now: number): boolean {
  const before = sighting.seen.get(raw);
  const same = before !== undefined && now - before < AWAY_MS;
  for (const [label, when] of sighting.seen) if (now - when >= AWAY_MS) sighting.seen.delete(label);
  sighting.seen.set(raw, now);
  return same;
}
/** While a question is open nothing is read, but a label that was dealt with is still seen to be there. */
export function stillThere(sighting: Sighting, raw: string, now: number): void {
  if (sighting.seen.has(raw)) sighting.seen.set(raw, now);
}
