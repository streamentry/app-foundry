import { useMemo, useState } from 'react';
import { I18nManager, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { monthCounts, placesUsed, yearPresence, yearOf, type DateKey, type Trip } from '../domain/index.ts';
import { IconButton } from './components';
import { Chip } from './fields';
import { MonthList } from './MonthList';
import { plural } from './format';
import { serif, space, useBorderTheme } from './theme';
import { BandLegend, YearBand } from './YearBand';

const LARGE_TEXT = 1.3;

/** The year band with its year switcher. At large text sizes it becomes a month list, and a person can pick either. */
export function YearSection({ trips, today }: { trips: readonly Trip[]; today: DateKey }) {
  const { p } = useBorderTheme();
  const { fontScale } = useWindowDimensions();
  const [year, setYear] = useState(() => yearOf(today));
  const [choice, setChoice] = useState<'band' | 'months' | null>(null);
  const mode = choice ?? (fontScale >= LARGE_TEXT ? 'months' : 'band');
  const presence = useMemo(() => yearPresence(year, trips, today), [year, trips, today]);
  const months = useMemo(() => monthCounts(year, trips, today), [year, trips, today]);
  const order = useMemo(() => placesUsed(trips), [trips]);
  const codes = useMemo(() => order.filter((c) => [...presence.values()].some((d) => d.places.includes(c))), [order, presence]);
  const away = [...presence.values()].filter((d) => !d.planned).length;
  const rtl = I18nManager.isRTL;
  return (
    <View>
      <View style={styles.header}>
        <IconButton icon={rtl ? 'chevronRight' : 'chevronLeft'} label={`Show ${year - 1}`} onPress={() => setYear(year - 1)} />
        <Text accessibilityRole="header" style={[serif, styles.year, { color: p.ink }]}>{String(year)}</Text>
        <IconButton icon={rtl ? 'chevronLeft' : 'chevronRight'} label={`Show ${year + 1}`} onPress={() => setYear(year + 1)} />
        <View style={styles.modes} accessibilityRole="radiogroup" accessibilityLabel="Year view">
          <Chip icon="calendar" label="Band" on={mode === 'band'} onPress={() => setChoice('band')} />
          <Chip icon="list" label="Months" on={mode === 'months'} onPress={() => setChoice('months')} />
        </View>
      </View>
      <Text style={[styles.summary, { color: p.muted }]}>{`${plural(away, 'day', 'days')} away in ${year}`}</Text>
      {mode === 'months' ? <MonthList months={months} year={year} /> : (
        <View
          accessible
          accessibilityLabel={`Year band for ${year}: ${plural(away, 'day', 'days')} away in ${plural(codes.length, 'place', 'places')}. Choose Months for a list.`}
        >
          <YearBand year={year} presence={presence} trips={trips} today={today} />
        </View>
      )}
      {mode === 'band' && codes.length > 0 ? <BandLegend codes={codes} order={order} /> : null}
      {mode === 'band' ? <Text style={[styles.caption, { color: p.muted }]}>Dashed: planned. Outlined: today. Corner mark: two places that day.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s },
  year: { fontSize: 24, fontWeight: '700', minWidth: 64, textAlign: 'center' },
  modes: { flexDirection: 'row', gap: space.s, marginStart: 'auto' },
  summary: { fontSize: 14, marginVertical: space.s },
  caption: { fontSize: 12, marginTop: space.s },
});
