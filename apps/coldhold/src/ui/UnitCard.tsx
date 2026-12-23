import { Pressable, StyleSheet, View } from 'react-native';
import { bandScale, type UnitRow } from '../domain/board.ts';
import type { DateKey } from '../domain/dates.ts';
import { presetOf } from '../domain/presets.ts';
import type { TempScale } from '../domain/temperature.ts';
import { t } from '../i18n';
import { BandBar } from './BandBar';
import { Badge, StatusChip } from './components';
import { describeRow, limitsText } from './describe.ts';
import { moment, when } from './format.ts';
import { showTemp } from './numbers.ts';
import { fonts, presetLook, radius, space, tabular, useHoldTheme, useStacked } from './theme.ts';
import { Text } from './Text';

/** A unit on the board: who read what and when, the thermometer band, then status and next check in words. */
export function UnitCard({ row, scale, today, onPress }: { row: UnitRow; scale: TempScale; today: DateKey; onPress: () => void }) {
  const { p } = useHoldTheme();
  const { unit, last, status, dueAt } = row;
  const band = bandScale(unit);
  const stacked = useStacked();
  const reading = last ? <Text style={[styles.value, tabular, { color: status === 'out' ? p.out : p.ink }]}>{showTemp(last.tenths, scale)}</Text> : null;
  return (
    <Pressable
      testID={`unit-${unit.id}`}
      accessibilityRole="button"
      accessibilityLabel={describeRow(row, scale, today)}
      accessibilityHint={t(status === 'noLimits' ? 'row.hintLimits' : 'row.hintRecord')}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: pressed ? p.well : p.panel, borderColor: status === 'out' ? p.out : p.rule }, status === 'out' && styles.cardOut]}
    >
      <View style={styles.top}>
        <Badge look={presetLook(p, presetOf(unit))} />
        <View style={styles.names}>
          <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>{unit.name}</Text>
          <Text style={[styles.meta, tabular, { color: p.muted }]} numberOfLines={2}>
            {last ? `${moment(last.takenAt, today)} · ${last.initials}` : t('row.none')}
          </Text>
        </View>
        {stacked ? null : reading}
      </View>
      {stacked ? reading : null}
      {band ? <BandBar scale={band} tenths={last?.tenths ?? null} status={status} /> : null}
      <View style={[styles.bottom, stacked && styles.bottomStacked]}>
        <StatusChip status={status} />
        <Text style={[styles.meta, tabular, !stacked && styles.limits, { color: p.muted }]} numberOfLines={2}>
          {status === 'ok' && dueAt !== null ? t('row.next', { time: when(dueAt, today) }) : limitsText(unit, scale)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.card, padding: space.m + 2, gap: space.m, marginBottom: space.s + 2 },
  cardOut: { borderWidth: 1.5 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  names: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.body, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  value: { fontFamily: fonts.figure, fontSize: 28, fontWeight: '700' },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m },
  bottomStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: space.s },
  limits: { flexShrink: 1, textAlign: 'right' },
});
