import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { HomeFigures as Figures } from '../domain/index.ts';
import { money } from './format';
import { microLabel, RADIUS, space, tabular, useCabTheme } from './theme';

function FigureRow({ icon, label, value, color }: { icon: IconName; label: string; value: string; color: string }) {
  const { p } = useCabTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.row, { borderBottomColor: p.rule }]}>
      <View style={styles.labelCell}>
        <Icon name={icon} size={20} color={p.accent} />
        <Text style={[microLabel, styles.label, { color: p.muted }]}>{label}</Text>
      </View>
      <Text style={[styles.value, tabular, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{value}</Text>
    </View>
  );
}

/** What is owed right now, what deposits are recorded, and this month's invoicing: three 34pt figures. */
export function HomeFigures({ figures, currency }: { figures: Figures; currency: string }) {
  const { p } = useCabTheme();
  return (
    <View style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <FigureRow icon="money" label="To collect" value={money(figures.toCollectMinor, currency)} color={figures.toCollectMinor > 0 ? p.owed : p.ink} />
      <FigureRow icon="coins" label="Deposits held" value={money(figures.depositsHeldMinor, currency)} color={p.ink} />
      <FigureRow icon="receipt" label="This month's invoiced" value={money(figures.invoicedThisMonthMinor, currency)} color={p.ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: RADIUS.panel, paddingHorizontal: space.l, marginBottom: space.l },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.s },
  labelCell: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexShrink: 1, maxWidth: '42%' },
  label: { flexShrink: 1 },
  value: { flexShrink: 1, fontSize: 34, lineHeight: 40, fontWeight: '600', textAlign: 'auto' },
});
