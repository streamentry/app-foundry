import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { I18nManager, ScrollView, StyleSheet, Text, View } from 'react-native';
import { bandLayout, placesUsed, type DayInfo, type DateKey, type Trip } from '../domain/index.ts';
import { BandCell, CELL, GAP, PATTERNS, PatternMarks, type PatternKind } from './BandCell';
import { monthShort, placeName } from './format';
import { space, useBorderTheme } from './theme';

const PITCH = CELL + GAP;
const LABEL_HEIGHT = 14;

interface Props {
  readonly year: number;
  readonly presence: ReadonlyMap<DateKey, DayInfo>;
  readonly trips: readonly Trip[];
  readonly today: DateKey;
}

/** Fill-in delays: newly occupied dates appear left to right across 200 ms. */
export function freshDelays(previous: ReadonlySet<DateKey> | null, now: ReadonlyMap<DateKey, DayInfo>): Map<DateKey, number> {
  const out = new Map<DateKey, number>();
  if (!previous) return out;
  const fresh = [...now.keys()].filter((d) => !previous.has(d)).sort();
  fresh.forEach((d, i) => out.set(d, Math.round((i / fresh.length) * 200)));
  return out;
}

export function patternFor(code: string, order: readonly string[]): PatternKind {
  return PATTERNS[Math.max(0, order.indexOf(code)) % PATTERNS.length] ?? 'solid';
}

/** The year as a grid of days: weeks run across, weekdays down, one cell per day. Scrolls sideways; today is outlined. */
export function YearBand({ year, presence, trips, today }: Props) {
  const { p } = useBorderTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const layout = useMemo(() => bandLayout(year), [year]);
  const order = useMemo(() => placesUsed(trips), [trips]);
  const seen = useRef<{ year: number; dates: Set<DateKey> | null }>({ year, dates: null });
  const delays = useMemo(() => freshDelays(seen.current.year === year ? seen.current.dates : null, presence), [presence, year]);
  useEffect(() => { seen.current = { year, dates: new Set(presence.keys()) }; }, [presence, year]);

  const columns = useMemo(() => {
    const cols: (typeof layout.slots)[] = Array.from({ length: layout.columns }, () => []);
    for (const s of layout.slots) cols[s.column]?.push(s);
    return cols;
  }, [layout]);

  const todayColumn = layout.slots.find((s) => s.date === today)?.column;
  const onSize = () => {
    if (todayColumn === undefined || I18nManager.isRTL) return;
    scroll.current?.scrollTo({ x: Math.max(0, todayColumn * PITCH - 120), animated: false });
  };

  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={onSize} contentContainerStyle={styles.content}>
      {columns.map((col, c) => {
        const monthIndex = layout.monthColumns.indexOf(c);
        return (
          <View key={c} style={styles.column}>
            <Text style={[styles.label, { color: p.muted }]} numberOfLines={1}>{monthIndex >= 0 ? monthShort(monthIndex + 1, year) : ''}</Text>
            {Array.from({ length: 7 }, (_, row) => {
              const slot = col.find((s) => s.row === row);
              if (!slot) return <View key={row} style={styles.spacer} />;
              const info = presence.get(slot.date);
              const code = info?.places[0] ?? null;
              return (
                <BandCell
                  key={slot.date}
                  code={code}
                  pattern={code ? patternFor(code, order) : 'solid'}
                  planned={info?.planned ?? false}
                  multiple={(info?.places.length ?? 0) > 1}
                  today={slot.date === today}
                  fillDelay={delays.get(slot.date) ?? null}
                />
              );
            })}
          </View>
        );
      })}
    </ScrollView>
  );
}

/** Pattern, code and name for each place that appears in the year. Pattern plus code, never colour alone. */
export function BandLegend({ codes, order }: { codes: readonly string[]; order: readonly string[] }) {
  const { p } = useBorderTheme();
  return (
    <View style={styles.legend}>
      {codes.map((code) => (
        <View key={code} style={styles.legendItem} accessible accessibilityLabel={`${code} is ${placeName(code)}`}>
          <View style={[styles.swatch, { backgroundColor: p.well, borderColor: p.rule }]}>
            <PatternMarks kind={patternFor(code, order)} p={p} />
            <Text style={[styles.swatchCode, { color: p.ink }]}>{code}</Text>
          </View>
          <Text style={[styles.legendText, { color: p.ink }]} numberOfLines={1}>{placeName(code)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: space.xs, paddingHorizontal: 2 },
  column: { marginEnd: GAP, gap: GAP },
  label: { fontSize: 10, fontWeight: '700', height: LABEL_HEIGHT },
  spacer: { width: CELL, height: CELL },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, marginTop: space.s },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.s, maxWidth: 220 },
  swatch: { width: CELL, height: CELL, borderRadius: 4, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  swatchCode: { fontSize: 10, fontWeight: '800' },
  legendText: { fontSize: 14, flexShrink: 1 },
});
