/** Money as integer minor units (cents) in the owner's own currency. No floats are ever stored. */

export const MAX_COST_MINOR = 100_000_000_00;

const GROUPED = /^\d{1,3}(,\d{3})*(\.\d{1,2})?$/;
const PLAIN = /^\d+(\.\d{1,2})?$/;

/** Strict parsing. Accepts "120", "120.5", "1,250.00". Rejects signs, symbols, exponents and 3+ decimals. */
export function parseMoney(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!GROUPED.test(raw) && !PLAIN.test(raw)) throw new RangeError('Enter a cost like 350 or 1,250.00');
  const [whole, frac = ''] = raw.replace(/,/g, '').split('.') as [string, string?];
  const minor = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isSafeInteger(minor) || minor > MAX_COST_MINOR) throw new RangeError('That cost is too large');
  return minor;
}

export function formatMoney(minor: number | null): string {
  if (minor === null) return '';
  const whole = Math.floor(minor / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${whole}.${String(minor % 100).padStart(2, '0')}`;
}

export function assertCost(cost: number | null): number | null {
  if (cost !== null && (!Number.isSafeInteger(cost) || cost < 0 || cost > MAX_COST_MINOR)) {
    throw new RangeError('Cost must be a positive amount');
  }
  return cost;
}
