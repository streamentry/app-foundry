import type { Claim, Segment, ServiceLabel, Session } from './types.ts';
import { makeClaim, makeLabel, makeSegment, makeSession } from './validate.ts';

/** Strict readers for unknown JSON. Each returns a validated record or throws a RangeError. */

export type Rec = Record<string, unknown>;

export function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}
export function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}
export function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}
export function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
export function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}
export function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}

export function readLabel(v: unknown): ServiceLabel {
  const r = asRecord(v, 'Service label');
  return makeLabel({ id: str(r, 'id'), code: str(r, 'code'), timed: bool(r, 'timed') });
}

function readSegment(v: unknown): Segment {
  const r = asRecord(v, 'Segment');
  return makeSegment({
    id: str(r, 'id'), code: str(r, 'code'), timed: bool(r, 'timed'), startedAt: str(r, 'startedAt'), stoppedAt: nullableStr(r, 'stoppedAt'),
    minutes: num(r, 'minutes'), overrun: bool(r, 'overrun'),
  });
}

export function readSession(v: unknown): Session {
  const r = asRecord(v, 'Session');
  const picks = list(r, 'tiePicks').map((p) => {
    if (typeof p !== 'string') throw new RangeError('Tie choices are not valid');
    return p;
  });
  return makeSession({
    id: str(r, 'id'), number: num(r, 'number'), clientCode: str(r, 'clientCode'), date: str(r, 'date'), status: str(r, 'status') as Session['status'],
    segments: list(r, 'segments').map(readSegment), tiePicks: picks, amendedFromId: nullableStr(r, 'amendedFromId'),
    amendReason: str(r, 'amendReason'), createdAt: str(r, 'createdAt'),
  });
}

export function readClaim(v: unknown): Claim {
  const r = asRecord(v, 'Claim');
  return makeClaim({
    id: str(r, 'id'), dateOfService: str(r, 'dateOfService'), clientCode: str(r, 'clientCode'), payer: str(r, 'payer'),
    amountMinor: num(r, 'amountMinor'), submittedOn: str(r, 'submittedOn'), status: str(r, 'status') as Claim['status'],
    denialReason: str(r, 'denialReason'), appealBy: nullableStr(r, 'appealBy'), writeOffReason: str(r, 'writeOffReason'),
  });
}
