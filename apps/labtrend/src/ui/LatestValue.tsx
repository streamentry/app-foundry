import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { DecimalSep, Result, ResultView, Test } from '../domain/index.ts';
import { changeSentence } from '../domain/changeLine.ts';
import { dateText, percentText, valueText } from './format';
import { BandChip } from './status';
import { microLabel, space, tabular, useLabTheme } from './theme';

function changeLine(test: Test, view: ResultView, previous: Result | undefined, sep: DecimalSep): { text: string; icon: 'chevronUp' | 'chevronDown' | 'info' } | null {
  if (!previous) return null;
  const since = dateText(previous.date);
  const { change } = view;
  if (!change) return { text: `Unit changed since ${since}`, icon: 'info' };
  if (change.direction === 'same') return { text: `No change since ${since}`, icon: 'info' };
  const pct = change.bps === null ? '' : percentText(change.bps, sep);
  const text = changeSentence(change.direction, valueText(Math.abs(change.delta), test.decimals, sep), pct, since);
  return { text, icon: change.direction === 'up' ? 'chevronUp' : 'chevronDown' };
}

/** The newest (or scrubbed) value large, with its date, change from the previous result and place against the user's range. */
export function LatestValue({ test, view, previous, sep, selected }: {
  test: Test; view: ResultView; previous: Result | undefined; sep: DecimalSep; selected: boolean;
}) {
  const { p } = useLabTheme();
  const value = valueText(view.result.mantissa, test.decimals, sep);
  const change = changeLine(test, view, previous, sep);
  return (
    <View accessible accessibilityLabel={`${selected ? 'Selected' : 'Latest'} ${test.name}: ${value} ${view.result.unit}, ${dateText(view.result.date)}${change ? `. ${change.text}` : ''}`}>
      <Text style={[microLabel, { color: p.muted }]}>{`${selected ? 'Selected' : 'Latest'} · ${dateText(view.result.date)}`}</Text>
      <View style={styles.valueRow}>
        <Text style={[styles.value, tabular, { color: p.ink }]} adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.6}>{value}</Text>
        {view.result.unit ? <Text style={[styles.unit, { color: p.muted }]}>{view.result.unit}</Text> : null}
      </View>
      <View style={styles.metaRow}>
        {change ? (
          <View style={styles.change}>
            <Icon name={change.icon} size={16} color={p.ink} weight="bold" />
            <Text style={[styles.changeText, { color: p.ink }]}>{change.text}</Text>
          </View>
        ) : null}
        <BandChip band={view.band} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.s, marginTop: space.xs },
  value: { fontSize: 44, lineHeight: 50, fontWeight: '600' },
  unit: { fontSize: 17, fontWeight: '500' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.m, marginTop: space.xs },
  change: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  changeText: { fontSize: 15, flexShrink: 1 },
});
