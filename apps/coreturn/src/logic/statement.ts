import { binCores, sumOf } from './board.ts';
import { fullDay, plus, type Day } from './day.ts';
import { sayMoney, type Coin } from './money.ts';
import type { Core, Shop } from './shop.ts';

export type StatementAsk = {
  readonly shop: Shop;
  readonly supplierId: string;
  readonly today: Day;
  readonly coin: Coin;
  readonly business: string;
};
const LOOK_BACK_DAYS = 365;

/** Day, receipt and reference: what somebody at the counter needs to find the line on their side. */
const trail = (core: Core): string =>
  [
    `Returned ${core.returned === null ? '' : fullDay(core.returned)}`,
    core.receipt === '' ? null : `receipt ${core.receipt}`,
    core.reference === '' ? null : `reference ${core.reference}`,
  ]
    .filter((part) => part !== null)
    .join(', ');

/**
 * Plain text to show or send at the counter. Holds only what concerns this supplier: no vehicle, no job, no notes,
 * nothing about other suppliers.
 */
export function statement({ shop, supplierId, today, coin, business }: StatementAsk): string {
  const name = shop.suppliers.find((s) => s.id === supplierId)?.name ?? '';
  const money = (minor: number): string => sayMoney(minor, coin);
  const waiting = binCores(shop, 'credit').filter((c) => c.supplierId === supplierId);
  const since = plus(today, -LOOK_BACK_DAYS);
  const short = shop.cores
    .filter((c) => c.supplierId === supplierId)
    .flatMap((c) =>
      c.end?.kind === 'credited' && c.end.amount < c.charge && c.end.day >= since
        ? [{ core: c, amount: c.end.amount }]
        : [],
    );

  const open =
    waiting.length === 0
      ? ['No returned core is waiting for a credit.']
      : [
          'Returned, credit not seen yet',
          ...waiting.map((c) => `- ${c.part}: ${money(c.charge)}. ${trail(c)}`),
          `Open: ${money(sumOf(waiting))}`,
        ];
  const less =
    short.length === 0
      ? []
      : [
          '',
          'Credited for less than the charge, last 12 months',
          ...short.map(
            ({ core, amount }) =>
              `- ${core.part}: ${money(amount)} of ${money(core.charge)}. ${trail(core)}`,
          ),
          `Difference: ${money(short.reduce((all, { core, amount }) => all + core.charge - amount, 0))}`,
        ];
  const from = business.trim() === '' ? '' : `From ${business.trim()}, `;
  return [`Core returns: ${name}`, `${from}${fullDay(today)}`, '', ...open, ...less].join('\n');
}
