import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { formatDayHeading, formatWeekday, type DayCell, type DayState } from '../../domain/index.ts';
import { hapticSelection } from '../haptics';
import { useReduceMotion } from '../motion';
import type { LogPalette } from '../palette';
import { MIN_TARGET, space, tabular, useLogTheme } from '../theme';

const DAY_SYMBOL: Readonly<Record<Exclude<DayState, 'none'>, IconName>> = { onTime: 'done', late: 'soon', missed: 'overdue', cancelled: 'close' };
const DAY_WORD: Readonly<Record<DayState, string>> = {
  none: 'no handover', onTime: 'on time', late: 'late handover', missed: 'missed handover', cancelled: 'cancelled handover',
};
const DAY_COLOR: Readonly<Record<Exclude<DayState, 'none'>, keyof LogPalette>> = { onTime: 'onTime', late: 'late', missed: 'missed', cancelled: 'revised' };

function Cell({ cell, selected, onPress }: { cell: DayCell; selected: boolean; onPress: () => void }) {
  const { p } = useLogTheme();
  const reduce = useReduceMotion();
  const fill = useRef(new Animated.Value(cell.state === 'none' || reduce ? 1 : 0.4)).current;
  useEffect(() => {
    if (cell.state === 'none' || reduce) { fill.setValue(1); return; }
    fill.setValue(0.4);
    Animated.spring(fill, { toValue: 1, speed: 24, bounciness: 6, useNativeDriver: true }).start();
  }, [cell.state, reduce, fill]);

  const color = cell.state === 'none' ? p.muted : p[DAY_COLOR[cell.state]];
  const dayNumber = Number(cell.key.slice(8));
  return (
    <View style={styles.cell}>
      <Text style={[styles.weekday, { color: p.muted }]}>{formatWeekday(cell.key)}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${formatDayHeading(cell.key)}: ${DAY_WORD[cell.state]}`}
        accessibilityHint={selected ? 'Shows every day again' : 'Shows only this day'}
        accessibilityState={{ selected }}
        onPress={() => { hapticSelection(); onPress(); }}
        style={[styles.circle, { borderColor: selected ? p.accent : p.rule, borderWidth: selected ? 2.5 : 1.5, backgroundColor: selected ? p.well : p.panel }]}
      >
        <Animated.View style={{ transform: [{ scale: fill }] }}>
          {cell.state === 'none'
            ? <Text style={[styles.number, tabular, { color }]}>{dayNumber}</Text>
            : <Icon name={DAY_SYMBOL[cell.state]} size={22} color={color} weight="semibold" />}
        </Animated.View>
      </Pressable>
    </View>
  );
}

/** Seven circles of the minimum touch size (44pt, 48dp on Android), oldest first, each showing the day's worst handover as a symbol. Wraps into two rows at large text. */
export function WeekStrip({ cells, selected, onSelect }: { cells: readonly DayCell[]; selected: string | null; onSelect: (key: string | null) => void }) {
  return (
    <View accessibilityRole="toolbar" accessibilityLabel="Handovers this week" style={styles.strip}>
      {cells.map((c) => <Cell key={c.key} cell={c} selected={selected === c.key} onPress={() => onSelect(selected === c.key ? null : c.key)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.s, marginBottom: space.l },
  cell: { alignItems: 'center', minWidth: 46, gap: 4 },
  weekday: { fontSize: 13 },
  circle: { width: MIN_TARGET, height: MIN_TARGET, borderRadius: MIN_TARGET / 2, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 16, fontWeight: '500' },
});
