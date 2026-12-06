import { convertMinor } from './money.ts';
import { yearOf, type DateKey } from './dates.ts';
import type { Account, BalanceEntry, Rate } from './types.ts';

export interface HighWater { readonly balanceMinor: number; readonly date: DateKey }

/** The largest balance entered for an account in a calendar year (earliest date on a tie), or null when none was entered. */
export function highWater(entries: readonly BalanceEntry[], accountId: string, year: number): HighWater | null {
  let best: HighWater | null = null;
  for (const e of entries) {
    if (e.accountId !== accountId || yearOf(e.date) !== year) continue;
    if (best === null || e.balanceMinor > best.balanceMinor || (e.balanceMinor === best.balanceMinor && e.date < best.date)) {
      best = { balanceMinor: e.balanceMinor, date: e.date };
    }
  }
  return best;
}

export interface AccountYear {
  readonly account: Account;
  readonly high: HighWater | null;
  /** The high-water in the home currency, or null when there is none or a needed rate is missing. */
  readonly convertedMinor: number | null;
  readonly missingRate: boolean;
}

export type ThresholdSide = 'ABOVE' | 'BELOW' | 'EQUAL';

export interface YearBalances {
  readonly year: number;
  readonly rows: readonly AccountYear[];
  /** Sum of converted per-account high-waters. */
  readonly totalMinor: number;
  /** Currencies that have a high-water but no rate for the year. The total is not final while this is not empty. */
  readonly missingCurrencies: readonly string[];
  readonly complete: boolean;
  readonly thresholdMinor: number | null;
  /** |total - threshold|, or null when incomplete or no threshold. */
  readonly differenceMinor: number | null;
  readonly side: ThresholdSide | null;
}

export function findRate(rates: readonly Rate[], year: number, currency: string): Rate | undefined {
  return rates.find((r) => r.year === year && r.currency === currency);
}

/**
 * Per-account year high-waters converted with the rates the person entered, summed and compared with their threshold.
 * Same-currency accounts need no rate. The comparison is withheld while any needed rate is missing.
 */
export function yearBalances(
  accounts: readonly Account[], entries: readonly BalanceEntry[], rates: readonly Rate[], home: string, thresholdMinor: number | null, year: number,
): YearBalances {
  const rows: AccountYear[] = accounts.map((account) => {
    const high = highWater(entries, account.id, year);
    if (!high) return { account, high: null, convertedMinor: null, missingRate: false };
    if (account.currency === home) return { account, high, convertedMinor: high.balanceMinor, missingRate: false };
    const rate = findRate(rates, year, account.currency);
    if (!rate) return { account, high, convertedMinor: null, missingRate: true };
    return { account, high, convertedMinor: convertMinor(high.balanceMinor, account.currency, home, rate.rateMicros), missingRate: false };
  });
  const totalMinor = rows.reduce((sum, r) => sum + (r.convertedMinor ?? 0), 0);
  const missingCurrencies = [...new Set(rows.filter((r) => r.missingRate).map((r) => r.account.currency))].sort();
  const complete = missingCurrencies.length === 0;
  const comparable = complete && thresholdMinor !== null;
  const differenceMinor = comparable ? Math.abs(totalMinor - (thresholdMinor as number)) : null;
  const side: ThresholdSide | null = !comparable ? null : totalMinor > (thresholdMinor as number) ? 'ABOVE' : totalMinor < (thresholdMinor as number) ? 'BELOW' : 'EQUAL';
  return { year, rows, totalMinor, missingCurrencies, complete, thresholdMinor, differenceMinor, side };
}
