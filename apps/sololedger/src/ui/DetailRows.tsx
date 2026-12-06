import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { microLabel, mono, space, useLedgerTheme } from './theme';

/** A label over a value, with a hairline under it. Numbers use the mono face. */
export function DetailRow({ label, value, numeric = false, color, children }: {
  label: string; value?: string; numeric?: boolean; color?: string; children?: ReactNode;
}) {
  const { p } = useLedgerTheme();
  return (
    <View accessible accessibilityLabel={value === undefined ? label : `${label}: ${value}`} style={[styles.row, { borderBottomColor: p.rule }]}>
      <Text style={[microLabel, { color: p.muted }]}>{label}</Text>
      {value === undefined ? null : <Text style={[numeric ? mono : null, styles.value, { color: color ?? p.ink }]}>{value}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2, minHeight: 52, justifyContent: 'center' },
  value: { fontSize: 16, textAlign: 'auto' },
});
