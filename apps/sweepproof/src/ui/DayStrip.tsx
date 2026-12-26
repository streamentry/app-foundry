import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Icon } from '@foundry/icons';
import { recentDaysLabel, type RecentDay } from '../domain/recentDays.ts';
import type { DayState } from '../domain/types.ts';
import { fonts, space, useSweepTheme, type SweepPalette } from './theme';

const CELL = 30;
const SLOT = 36;
const WEEK = 7;

/** Fill, border and symbol for one day. Each state has a distinct shape, not only a colour. */
function cellLook(p: SweepPalette, state: DayState): { style: ViewStyle; cross: boolean } {
  switch (state) {
    case 'done':
      return { style: { backgroundColor: p.done, borderWidth: 0 }, cross: false };
    case 'doneWithIssues':
      return { style: { backgroundColor: p.issue, borderWidth: 0 }, cross: false };
    case 'missed':
      return { style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: p.missed }, cross: true };
    case 'notExpected':
      return { style: { backgroundColor: p.well, borderWidth: 0 }, cross: false };
    case 'expected':
    case 'inProgress':
    case 'unfinished':
      return { style: { backgroundColor: 'transparent', borderWidth: 2, borderColor: p.expected }, cross: false };
  }
}

function weeksOf(days: readonly RecentDay[]): RecentDay[][] {
  const rows: RecentDay[][] = [];
  for (let i = 0; i < days.length; i += WEEK) rows.push(days.slice(i, i + WEEK));
  return rows;
}

/**
 * Last few weeks as a grid of squares, oldest first. The whole strip is one spoken summary; the
 * grid and legend are hidden from screen readers.
 */
export function DayStrip({ days }: { days: readonly RecentDay[] }) {
  const { p } = useSweepTheme();
  const today = days.at(-1)?.date ?? null;
  const weeks = Math.round(days.length / WEEK);
  const caption = weeks === 1 ? 'Last week' : `Last ${weeks} weeks`;
  return (
    <View style={styles.wrap}>
      <Text style={[styles.caption, { color: p.muted }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {caption}
      </Text>
      <View accessible accessibilityLabel={recentDaysLabel(days)} style={styles.grid}>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {weeksOf(days).map((row, r) => (
            <View key={r} style={styles.row}>
              {row.map((day) => {
                const look = cellLook(p, day.state);
                const isToday = day.date === today;
                return (
                  <View key={day.date} style={[styles.slot, isToday ? { borderWidth: 2, borderColor: p.ink, borderRadius: 9 } : null]}>
                    <View style={[styles.cell, look.style, look.cross ? styles.center : null]}>
                      {look.cross ? <Icon name="close" size={14} color={p.missed} weight="bold" /> : null}
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>
      <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <LegendItem label="Done" color={p.done} />
        <LegendItem label="Issues" color={p.issue} />
        <LegendItem label="Missed" color={p.missed} outlined cross />
      </View>
    </View>
  );
}

function LegendItem({ label, color, outlined = false, cross = false }: { label: string; color: string; outlined?: boolean; cross?: boolean }) {
  const { p } = useSweepTheme();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, outlined ? { borderWidth: 2, borderColor: color, backgroundColor: 'transparent' } : { backgroundColor: color }]}>
        {cross ? <Icon name="close" size={10} color={color} weight="bold" /> : null}
      </View>
      <Text style={[styles.legendText, { color: p.muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s, marginBottom: space.m },
  caption: { fontFamily: fonts.body, fontSize: 13 },
  grid: { gap: space.xs },
  row: { flexDirection: 'row' },
  slot: { width: SLOT, height: SLOT, alignItems: 'center', justifyContent: 'center' },
  cell: { width: CELL, height: CELL, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  swatch: { width: 14, height: 14, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  legendText: { fontFamily: fonts.body, fontSize: 13 },
});
