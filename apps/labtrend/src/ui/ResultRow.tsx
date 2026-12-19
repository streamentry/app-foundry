import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { type DecimalSep, type ResultView, type Test } from '../domain/index.ts';
import { t } from '../i18n';
import { dateText, valueText } from './format';
import { BandChip } from './status';
import { BAND_ICON, bandColor, space, tabular, useLabTheme } from './theme';

/** One result: a band symbol on the leading edge, test and date, the value and its place against the user's range. */
export function ResultRow({ test, view, sep, onPress }: { test: Test; view: ResultView; sep: DecimalSep; onPress: () => void }) {
  const { p } = useLabTheme();
  const value = valueText(view.result.mantissa, test.decimals, sep);
  const unit = view.result.unit ? ` ${view.result.unit}` : '';
  const color = bandColor(p, view.band);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.resultRowSpoken(test.name, `${value}${unit}`, dateText(view.result.date), t.bandLabels[view.band])}
      accessibilityHint={t.opensResultHint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : 'transparent' }]}
    >
      <View style={[styles.disc, { backgroundColor: p.well }]}><Icon name={BAND_ICON[view.band]} size={20} color={color} weight="semibold" /></View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: p.ink }]} numberOfLines={1}>{test.name}</Text>
        <Text style={[styles.sub, { color: p.muted }]} numberOfLines={1}>{`${dateText(view.result.date)}${view.result.lab ? ` · ${view.result.lab}` : ''}`}</Text>
      </View>
      <View style={styles.end}>
        <Text style={[styles.value, tabular, { color: p.ink }]}>{`${value}${unit}`}</Text>
        <BandChip band={view.band} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  disc: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600' },
  sub: { fontSize: 14, marginTop: 1 },
  end: { alignItems: 'flex-end', gap: 4 },
  value: { fontSize: 17, fontWeight: '600' },
});
