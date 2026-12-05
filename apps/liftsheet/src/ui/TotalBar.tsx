import { StyleSheet, Text, View, type ColorValue } from 'react-native';
import { formatCurrency, formatRatePercent, type EstimateTotals } from '../domain/index.ts';
import { fonts, space, tabular, useLiftTheme } from './theme';
import type { ReactNode } from 'react';

/** The estimate total for a screen's pinned footer, above the dominant action: 34pt figure, then approved and declined apart. */
export function TotalBar({ totals, currency, taxBps, action }: { totals: EstimateTotals; currency: string; taxBps: number; action: ReactNode }) {
  const { p } = useLiftTheme();
  const m = (n: number) => formatCurrency(n, currency);
  const summary = `Estimate total ${m(totals.quoted.total)}. Approved ${m(totals.approved.total)}. Declined ${m(totals.declined.total)}.`;
  const tax = taxBps > 0 ? ` incl. ${formatRatePercent(taxBps)}% tax` : '';
  return (
    <View>
      <View accessible accessibilityLabel={summary} style={styles.figures}>
        <View style={styles.flex}>
          <Text style={[styles.label, { color: p.muted }]}>{`ESTIMATE${tax}`.toUpperCase()}</Text>
          <Text style={[styles.total, tabular, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit>{m(totals.quoted.total)}</Text>
        </View>
        <View style={styles.side}>
          <Side label="APPROVED" value={m(totals.approved.total)} color={p.ok} />
          <Side label="DECLINED" value={m(totals.declined.total)} color={p.declined} />
        </View>
      </View>
      {action}
    </View>
  );
}

function Side({ label, value, color }: { label: string; value: string; color: ColorValue }) {
  return (
    <View style={styles.sideRow}>
      <Text style={[styles.sideLabel, { color }]}>{label}</Text>
      <Text style={[styles.sideValue, tabular, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  figures: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  label: { fontFamily: fonts.body, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  total: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 40, fontWeight: '800' },
  side: { alignItems: 'flex-end', gap: 2 },
  sideRow: { flexDirection: 'row', gap: space.s, alignItems: 'baseline' },
  sideLabel: { fontFamily: fonts.body, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  sideValue: { fontFamily: fonts.heading, fontSize: 15, fontWeight: '700' },
});
