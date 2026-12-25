import { LIMITS } from './change.ts';
import { latinDigits } from './tape.ts';

export type CostRead = { readonly ok: true; readonly cost: number | null } | { readonly ok: false };

/** A sum with at most two decimals, in hundredths. A comma is a decimal mark, so "1,234" is refused and not guessed at. */
export function readCost(text: string): CostRead {
  const t = latinDigits(text);
  if (t === '') return { ok: true, cost: null };
  const form = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(t);
  if (form === null) return { ok: false };
  const cost = Number(form[1]) * 100 + Number((form[2] ?? '').padEnd(2, '0'));
  return cost > LIMITS.cost ? { ok: false } : { ok: true, cost };
}

export const costFigure = (cost: number): string =>
  `${Math.floor(cost / 100)}.${String(cost % 100).padStart(2, '0')}`;
/** Without a currency: the owner has one, and the app does not need to know which. */
export const sayCost = (cost: number): string =>
  cost % 100 === 0 ? String(cost / 100) : costFigure(cost);
