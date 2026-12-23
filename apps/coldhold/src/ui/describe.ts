import { BOARD_STATUS_KEYS, type UnitRow } from '../domain/board.ts';
import type { DateKey } from '../domain/dates.ts';
import { describeLimits, KIND_KEYS, type HoldUnit } from '../domain/units.ts';
import { t } from '../i18n';
import type { TempScale } from '../domain/temperature.ts';
import { moment, when } from './format.ts';
import { sayTemp, showTemp } from './numbers.ts';

/** What a screen reader says for a unit card: name, status, reading, limits and next check, in words. */
export function describeRow(row: UnitRow, scale: TempScale, today: DateKey): string {
  const { unit, last, status } = row;
  return [
    unit.name,
    t(KIND_KEYS[unit.kind]),
    t(BOARD_STATUS_KEYS[status]),
    last ? t('row.last', { temp: sayTemp(last.tenths, scale), time: moment(last.takenAt, today), initials: last.initials }) : t('row.none'),
    t('row.limits', { limits: spokenLimits(unit, scale) }),
    ...(row.dueAt !== null && status === 'ok' ? [t('row.next', { time: when(row.dueAt, today) })] : []),
  ].join(t('list.sep'));
}

/** The limits in the reader's scale: "max 41.0°F". */
export function limitsText(unit: Pick<HoldUnit, 'minTenths' | 'maxTenths'>, scale: TempScale): string {
  return describeLimits(unit, (tenths) => showTemp(tenths, scale), t);
}

/** The same limits for a screen reader: "max minus 18.0 degrees Celsius". */
export function spokenLimits(unit: Pick<HoldUnit, 'minTenths' | 'maxTenths'>, scale: TempScale): string {
  return describeLimits(unit, (tenths) => sayTemp(tenths, scale), t);
}
