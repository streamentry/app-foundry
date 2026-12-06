import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { YearBalances } from '../domain/index.ts';
import { money } from './format';
import { microLabel, RADIUS, space, tabular, useBorderTheme } from './theme';

/** The year's aggregate high-water in the home currency against the threshold the person set. Withheld while a rate is missing. */
export function BalanceSummary({ y, home }: { y: YearBalances; home: string }) {
  const { p } = useBorderTheme();
  let icon: IconName = 'info';
  let color = p.muted;
  let line = 'No threshold set';
  if (y.thresholdMinor !== null && !y.complete) {
    line = `Add a ${y.missingCurrencies.join(', ')} rate for ${y.year} to compare`;
  } else if (y.side !== null) {
    const diff = money(y.differenceMinor ?? 0, home);
    if (y.side === 'EQUAL') { icon = 'ok'; color = p.within; line = 'Equal to your threshold'; }
    else if (y.side === 'ABOVE') { icon = 'warning'; color = p.near; line = `Above your threshold by ${diff}`; }
    else { icon = 'ok'; color = p.within; line = `Below your threshold by ${diff}`; }
  }
  const total = money(y.totalMinor, home);
  return (
    <View
      accessible
      accessibilityLabel={`High-water total for ${y.year}: ${total}${y.complete ? '' : ', not final, a rate is missing'}. ${line}.`}
      style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}
    >
      <Text style={[microLabel, { color: p.muted }]}>{`High-water total ${y.year}`}</Text>
      <Text style={[tabular, styles.big, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{total}</Text>
      <View style={styles.line}>
        <Icon name={icon} size={20} color={color} weight="semibold" />
        <Text style={[styles.lineText, { color }]}>{line}</Text>
      </View>
      {y.thresholdMinor !== null ? <Text style={[styles.meta, { color: p.muted }]}>{`Threshold ${money(y.thresholdMinor, home)} · you set this`}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, marginBottom: space.m, gap: 2 },
  big: { fontSize: 34, fontWeight: '700' },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.xs },
  lineText: { flex: 1, fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 13 },
});
