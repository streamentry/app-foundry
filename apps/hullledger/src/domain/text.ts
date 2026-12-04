export const MAX_NAME = 60;
export const MAX_TEXT = 500;

/** Trims, strips invisible control characters and enforces a length bound. */
export function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}

export function plural(n: number, word: string, many = `${word}s`): string {
  return `${n} ${n === 1 ? word : many}`;
}
