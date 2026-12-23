import { msg, UserError, type MessageKey } from './messages.ts';

export const MAX_NAME = 60;
export const MAX_TEXT = 300;

/** Trims, strips invisible control characters and enforces a length bound. */
export function cleanText(value: string, max: number, label: MessageKey, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new UserError('err.required', { label: msg(label) });
  if (trimmed.length > max) throw new UserError('err.tooLong', { label: msg(label), max });
  return trimmed;
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}

export function plural(n: number, word: string, many = `${word}s`): string {
  return `${n} ${n === 1 ? word : many}`;
}

/** One to four letters or digits, each with the vowel signs and accents its script needs (रा, สม, É). */
const INITIALS_RE = /^(?:[\p{L}\p{N}]\p{M}*){1,4}$/u;
/** Room for four letters with their marks; cleanInitials has the last word. */
export const MAX_INITIALS_INPUT = 8;

/** Initials identify who took a reading or ticked a task: 1 to 4 letters or digits, stored upper-case. */
export function cleanInitials(value: string): string {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) throw new UserError('err.initialsRequired');
  if (!INITIALS_RE.test(trimmed)) throw new UserError('err.initialsFormat');
  return trimmed;
}
