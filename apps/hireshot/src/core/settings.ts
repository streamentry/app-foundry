import { coin } from './check.ts';
import type { Coin } from './coin.ts';
import { flag, maybe, oneOf, orNull, raw, whole } from './field.ts';

export type NudgeKind = 'due' | 'deposit' | 'clear';
export const NUDGE_KINDS: readonly NudgeKind[] = ['due', 'deposit', 'clear'];

/** How strongly the outgoing picture covers the finder. The first step is off. */
export const GHOSTS = [0, 0.25, 0.45, 0.65] as const;
export const GHOST_NAMES = ['Off', 'Faint', 'Half', 'Strong'] as const;

export type Settings = {
  readonly nudges: Readonly<Record<NudgeKind, boolean>>;
  readonly depositDays: number;
  /** Null: the hour at which the app is usually opened. */
  readonly hour: number | null;
  readonly ghost: number;
  /** For the next deposit. Sums that are there already keep their own. */
  readonly coin: Coin;
};
export const DEPOSIT_DAYS: readonly number[] = [3, 7, 14, 30];
export const EARLIEST_HOUR = 8;
export const LATEST_HOUR = 20;
export const USUAL: Settings = {
  nudges: { due: true, deposit: true, clear: true },
  depositDays: 7,
  hour: null,
  ghost: 2,
  coin: { mark: '$', places: 2 },
};

export const inspectSettings = (value: unknown): Settings | null =>
  orNull(() => {
    const s = raw(value);
    const nudges = raw(s.nudges);
    return {
      nudges: { due: flag(nudges.due), deposit: flag(nudges.deposit), clear: flag(nudges.clear) },
      depositDays: oneOf(s.depositDays, DEPOSIT_DAYS),
      hour: maybe(s.hour, (hour) => whole(hour, EARLIEST_HOUR, LATEST_HOUR)),
      ghost: whole(s.ghost, 0, GHOSTS.length - 1),
      coin: coin(s.coin),
    };
  });
