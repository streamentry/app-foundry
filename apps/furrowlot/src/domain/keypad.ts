export type Key =
  '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'back' | 'clear';
export const DIGITS = 5;
export const DECIMALS = 2;

/** The text on the weigh screen after one key. Keys that would make a number no scale shows do nothing. */
export function pressKey(text: string, key: string): string {
  if (key === 'clear') return '';
  if (key === 'back') return text.slice(0, -1);
  if (key === '.') {
    if (text.includes('.')) return text;
    return text === '' ? '0.' : `${text}.`;
  }
  if (!/^\d$/.test(key)) return text;
  const [whole = '', part] = text.split('.');
  if (part !== undefined) return part.length >= DECIMALS ? text : text + key;
  if (whole === '0') return key;
  return whole.length >= DIGITS ? text : text + key;
}
