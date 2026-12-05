import { MAX_CHILD_NAME, MAX_CHILDREN, MAX_GRACE_MINUTES, MAX_LABEL, DEFAULT_OTHER_LABEL, type Counters, type Settings } from './types.ts';
import { MAX_BPS } from './money.ts';

const keepChar = (code: number, allowNewline: boolean): boolean => {
  if (code === 10) return allowNewline;
  return code >= 32 && code !== 127;
};

function stripControl(value: string, allowNewline: boolean): string {
  let out = '';
  for (const ch of value) if (keepChar(ch.codePointAt(0) ?? 0, allowNewline)) out += ch;
  return out;
}

/** Single-line text: control characters removed, runs of white space collapsed, trimmed. */
export function cleanLine(value: unknown, label: string, max: number, required = false): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = stripControl(value.replace(/\s+/g, ' '), false).trim();
  if (required && !text) throw new RangeError(`Enter ${label.toLowerCase()}`);
  if (text.length > max) throw new RangeError(`${label} is limited to ${max} characters`);
  return text;
}

/** Multi-line text: line breaks kept, other control characters removed. */
export function cleanBlock(value: unknown, label: string, max: number, required = false): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = stripControl(value.replace(/\r\n?/g, '\n'), true).trim();
  if (required && !text) throw new RangeError(`Enter ${label.toLowerCase()}`);
  if (text.length > max) throw new RangeError(`${label} is limited to ${max} characters`);
  return text;
}

export function cleanId(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError('A record id is not valid');
  return value;
}

export function cleanChildren(values: readonly unknown[]): string[] {
  if (!Array.isArray(values)) throw new RangeError('Children must be a list');
  if (values.length > MAX_CHILDREN) throw new RangeError(`At most ${MAX_CHILDREN} children`);
  const names = values.map((v) => cleanLine(v, 'A child name', MAX_CHILD_NAME, true));
  if (names.some((n) => n.includes(','))) throw new RangeError('Use a first name or initials, without commas');
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) throw new RangeError('Each child name must be different');
  return names;
}

export function assertSeq(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) throw new RangeError('An entry number is not valid');
  return value;
}

export function assertCurrency(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Z]{3}$/.test(value)) throw new RangeError('Choose a three-letter currency code');
  return value;
}

export function assertBps(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > MAX_BPS) {
    throw new RangeError(`${label} must be between 0 and 100 percent`);
  }
  return value;
}

export function makeSettings(s: Settings): Settings {
  if (typeof s.setupDone !== 'boolean') throw new RangeError('Settings are not valid');
  const grace = s.graceMinutes;
  if (typeof grace !== 'number' || !Number.isSafeInteger(grace) || grace < 0 || grace > MAX_GRACE_MINUTES) {
    throw new RangeError(`Grace must be whole minutes from 0 to ${MAX_GRACE_MINUTES}`);
  }
  return {
    setupDone: s.setupDone,
    otherParentLabel: cleanLine(s.otherParentLabel, 'The label', MAX_LABEL) || DEFAULT_OTHER_LABEL,
    children: cleanChildren(s.children),
    graceMinutes: grace,
    otherShareBps: s.otherShareBps === null ? null : assertBps(s.otherShareBps, 'The split share'),
    currency: assertCurrency(s.currency),
  };
}

export function makeCounters(c: Counters): Counters {
  return { nextSeq: assertSeq(c.nextSeq) };
}

/** Counters never go backwards: the larger of each pair wins. */
export function mergeCounters(a: Counters, b: Counters): Counters {
  return { nextSeq: Math.max(a.nextSeq, b.nextSeq) };
}

export function takeSeq(counters: Counters): { seq: number; counters: Counters } {
  return { seq: counters.nextSeq, counters: { nextSeq: counters.nextSeq + 1 } };
}
