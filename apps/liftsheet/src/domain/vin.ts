/** VIN check digit, ISO 3779 as used in North America (position 9). A warning only: other regions do not use it. */

const VALUES: Readonly<Record<string, number>> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
};
const WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2] as const;

export const VIN_WARNING = 'Check digit does not match — verify the VIN';

function valueOf(ch: string): number | null {
  if (/^[0-9]$/.test(ch)) return Number(ch);
  return VALUES[ch] ?? null;
}

/** The expected check character for a 17-character VIN, or null when it has a character that is not allowed. */
export function expectedCheckDigit(vin: string): string | null {
  const text = vin.trim().toUpperCase();
  if (text.length !== 17) return null;
  let sum = 0;
  for (const [i, ch] of [...text].entries()) {
    const v = valueOf(ch);
    if (v === null) return null;
    sum += v * (WEIGHTS[i] ?? 0);
  }
  const rem = sum % 11;
  return rem === 10 ? 'X' : String(rem);
}

/** True when a 17-character VIN passes the check. Anything else is false. */
export function vinCheckDigitOk(vin: string): boolean {
  const text = vin.trim().toUpperCase();
  return expectedCheckDigit(text) === text[8];
}

/** The warning to show for a VIN, or null. Only 17-character VINs are checked; the warning never blocks a save. */
export function vinWarning(vin: string): string | null {
  const text = vin.trim();
  if (text.length !== 17) return null;
  return vinCheckDigitOk(text) ? null : VIN_WARNING;
}
