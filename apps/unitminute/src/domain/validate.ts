import { assertDateKey, assertStamp } from './dates.ts';
import { MAX_MONEY_MINOR } from './money.ts';
import {
  CLAIM_STATUSES, MAX_CLIENT_CODE, MAX_CODE, MAX_SEGMENT_MINUTES, MAX_SEGMENTS, MAX_TEXT, MAX_TIE_PICKS, SESSION_STATUSES,
  type Claim, type Counters, type Segment, type ServiceLabel, type Session, type Settings,
} from './types.ts';

interface TextRule { readonly required?: boolean; readonly max?: number }

/** Trims text, enforces a length cap and rejects control characters. */
export function cleanText(value: string, label: string, rule: TextRule = {}): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = value.trim();
  if (rule.required && !text) throw new RangeError(`${label} is required`);
  if (text.length > (rule.max ?? MAX_TEXT)) throw new RangeError(`${label} is too long`);
  // eslint-disable-next-line no-control-regex -- rejecting control characters on purpose
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) throw new RangeError(`${label} has characters that cannot be stored`);
  return text;
}

export function cleanId(value: string, label = 'Id'): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError(`${label} is not valid`);
  return value;
}

export function intIn(value: number, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

export function oneOf<T extends string>(value: string, options: readonly T[], label: string): T {
  const found = options.find((o) => o === value);
  if (found === undefined) throw new RangeError(`${label} is not valid`);
  return found;
}

/** A client code is the only identifier kept: no name, date of birth or diagnosis. Single line, no spaces at the ends. */
export function cleanClientCode(value: string): string {
  const code = cleanText(value, 'Client code', { required: true, max: MAX_CLIENT_CODE });
  if (/[\r\n]/.test(code)) throw new RangeError('Client code must be one line');
  return code;
}

export function cleanCode(value: string): string {
  const code = cleanText(value, 'Service code', { required: true, max: MAX_CODE });
  if (/[\r\n]/.test(code)) throw new RangeError('Service code must be one line');
  return code;
}

export function makeLabel(l: ServiceLabel): ServiceLabel {
  if (typeof l.timed !== 'boolean') throw new RangeError('Timed or untimed is not valid');
  return { id: cleanId(l.id), code: cleanCode(l.code), timed: l.timed };
}

export function makeSettings(s: Settings): Settings {
  if (typeof s.currency !== 'string' || !/^[A-Z]{3}$/.test(s.currency.trim().toUpperCase())) throw new RangeError('Currency must be three letters, like USD');
  return { currency: s.currency.trim().toUpperCase(), setupDone: Boolean(s.setupDone) };
}

export function makeCounters(c: Counters): Counters {
  return { nextSession: intIn(c.nextSession, 1, 1_000_000_000, 'Session counter') };
}

export function makeSegment(s: Segment): Segment {
  const startedAt = assertStamp(s.startedAt, 'Start time');
  const stoppedAt = s.stoppedAt === null ? null : assertStamp(s.stoppedAt, 'Stop time');
  if (stoppedAt !== null && Date.parse(stoppedAt) < Date.parse(startedAt)) throw new RangeError('A segment stops before it starts');
  if (typeof s.timed !== 'boolean' || typeof s.overrun !== 'boolean') throw new RangeError('A segment is not valid');
  const minutes = intIn(s.minutes, 0, MAX_SEGMENT_MINUTES, 'Minutes');
  if (!s.timed && (minutes !== 0 || s.overrun)) throw new RangeError('An untimed service has no minutes');
  if (s.timed && stoppedAt === null && (minutes !== 0 || s.overrun)) throw new RangeError('A running segment has no minutes yet');
  return { id: cleanId(s.id), code: cleanCode(s.code), timed: s.timed, startedAt, stoppedAt, minutes, overrun: s.overrun };
}

function checkActive(status: Session['status'], segments: readonly Segment[]): void {
  const open = segments.filter((s) => s.stoppedAt === null);
  if (status === 'running') {
    const last = segments[segments.length - 1];
    if (open.length > 1 || (open.length === 1 && open[0] !== last)) throw new RangeError('Only the latest segment can be running');
  } else if (open.length > 0) {
    throw new RangeError('A segment is still running in a session that is not running');
  }
  if (segments.some((s) => !s.timed && s.stoppedAt === null)) throw new RangeError('An untimed service cannot be running');
}

export function makeSession(s: Session): Session {
  const status = oneOf(s.status, SESSION_STATUSES, 'Session status');
  if (!Array.isArray(s.segments) || s.segments.length > MAX_SEGMENTS) throw new RangeError('A session has too many segments');
  const segments = s.segments.map(makeSegment);
  if (new Set(segments.map((x) => x.id)).size !== segments.length) throw new RangeError('A session has duplicate segment ids');
  checkActive(status, segments);
  if (!Array.isArray(s.tiePicks) || s.tiePicks.length > MAX_TIE_PICKS) throw new RangeError('Tie choices are not valid');
  const amendedFromId = s.amendedFromId === null ? null : cleanId(s.amendedFromId);
  const amendReason = cleanText(s.amendReason, 'Reason', { max: MAX_TEXT, required: amendedFromId !== null });
  if (amendedFromId === null && amendReason) throw new RangeError('Only an amended copy has a reason');
  return {
    id: cleanId(s.id), number: intIn(s.number, 1, 1_000_000_000, 'Session number'), clientCode: cleanClientCode(s.clientCode),
    date: assertDateKey(s.date), status, segments, tiePicks: s.tiePicks.map((p) => cleanCode(p)),
    amendedFromId, amendReason, createdAt: assertStamp(s.createdAt, 'Created time'),
  };
}

export function makeClaim(c: Claim): Claim {
  const status = oneOf(c.status, CLAIM_STATUSES, 'Claim status');
  const dateOfService = assertDateKey(c.dateOfService);
  const submittedOn = assertDateKey(c.submittedOn);
  if (submittedOn < dateOfService) throw new RangeError('A claim cannot be submitted before the date of service');
  const amountMinor = intIn(c.amountMinor, 1, MAX_MONEY_MINOR, 'Amount');
  const writeOffReason = cleanText(c.writeOffReason, 'Write-off reason', { max: MAX_TEXT, required: status === 'writtenOff' });
  if (status !== 'writtenOff' && writeOffReason) throw new RangeError('Only a written-off claim has a write-off reason');
  return {
    id: cleanId(c.id), dateOfService, clientCode: cleanClientCode(c.clientCode), payer: cleanText(c.payer, 'Payer', { required: true, max: 80 }),
    amountMinor, submittedOn, status, denialReason: cleanText(c.denialReason, 'Denial reason', { max: MAX_TEXT }),
    appealBy: c.appealBy === null ? null : assertDateKey(c.appealBy), writeOffReason,
  };
}
