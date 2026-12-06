import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { parseMoney, parsePercent, type DecimalSep } from '../domain/index.ts';
import { expenseShareText } from './status';
import { RADIUS, space, useLogTheme } from './theme';

/** Live split under the amount fields, so the shares are visible before saving. Empty until both values parse. */
export function SharePreview({ amountText, shareText, sep, currency }: { amountText: string; shareText: string; sep: DecimalSep; currency: string }) {
  const { p } = useLogTheme();
  let text: string | null = null;
  try {
    const amount = parseMoney(amountText, sep);
    const bps = parsePercent(shareText, sep);
    if (amount !== null && amount > 0 && bps !== null) text = expenseShareText(amount, bps, currency);
  } catch {
    text = null;
  }
  if (!text) return null;
  return (
    <View accessible accessibilityLabel={text} style={[styles.preview, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Icon name="coins" size={22} color={p.accent} />
      <Text style={[styles.text, { color: p.ink }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderRadius: RADIUS.panel, padding: space.m, marginBottom: space.l },
  text: { flex: 1, fontSize: 16 },
});
