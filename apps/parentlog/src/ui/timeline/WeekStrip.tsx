import { useEffect, useRef } from 'react';
import { Animated, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { formatDayHeading, formatWeekday, MAX_WEEKS_BACK, type DayCell, type DayState } from '../../domain/index.ts';
import { IconButton } from '../components';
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
export function WeekStrip({ cells, selected, onSelect, weeksBack, onWeeksBack }: {
  cells: readonly DayCell[]; selected: string | null; onSelect: (key: string | null) => void; weeksBack: number; onWeeksBack: (n: number) => void;
}) {
  const { p } = useLogTheme();
  const first = cells[0]?.key;
  const last = cells[cells.length - 1]?.key;
  // Chevrons follow the reading direction; "earlier" and "later" keep their meaning.
  const earlierIcon: IconName = I18nManager.isRTL ? 'chevronRight' : 'chevronLeft';
  const laterIcon: IconName = I18nManager.isRTL ? 'chevronLeft' : 'chevronRight';
  const range = weeksBack > 0 && first && last ? `${formatDayHeading(first)} – ${formatDayHeading(last)}` : 'This week';
  return (
    <>
      <View style={styles.header}>
        <IconButton icon={earlierIcon} label="Earlier week" disabled={weeksBack >= MAX_WEEKS_BACK} onPress={() => onWeeksBack(Math.min(MAX_WEEKS_BACK, weeksBack + 1))} />
        <Text accessibilityRole="header" style={[styles.range, { color: p.muted }]}>{range}</Text>
        {weeksBack > 0
          ? <IconButton icon={laterIcon} label="Later week" onPress={() => onWeeksBack(weeksBack - 1)} />
          : <View style={styles.spacer} />}
      </View>
      <View accessibilityRole="toolbar" accessibilityLabel={weeksBack > 0 ? `Handovers, ${range}` : 'Handovers this week'} style={styles.strip}>
        {cells.map((c) => <Cell key={c.key} cell={c} selected={selected === c.key} onPress={() => onSelect(selected === c.key ? null : c.key)} />)}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.s },
  range: { flex: 1, fontSize: 15, textAlign: 'center' },
  spacer: { width: MIN_TARGET, height: MIN_TARGET },
  strip: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.s, marginBottom: space.l },
  cell: { alignItems: 'center', minWidth: 46, gap: 4 },
  weekday: { fontSize: 13 },
  circle: { width: MIN_TARGET, height: MIN_TARGET, borderRadius: MIN_TARGET / 2, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 16, fontWeight: '500' },
});
