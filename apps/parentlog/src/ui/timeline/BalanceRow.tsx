import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { balanceDirection, type Balance } from '../../domain/index.ts';
import { money } from '../format';
import { RADIUS, space, tabular, useLogTheme } from '../theme';

export function balanceWords(balance: Balance, otherLabel: string): string {
  const direction = balanceDirection(balance.netMinor);
  if (direction === 'owedToMe') return `${otherLabel} owes you`;
  if (direction === 'iOwe') return `You owe ${otherLabel}`;
  return 'All even';
}

/** The running shared-expense balance at 28pt tabular, with the direction in words. Opens the expense list. */
export function BalanceRow({ balance, currency, otherLabel }: { balance: Balance; currency: string; otherLabel: string }) {
  const { p } = useLogTheme();
  const words = balanceWords(balance, otherLabel);
  const figure = money(Math.abs(balance.netMinor), currency);
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`Shared expenses: ${words}, ${figure}`} accessibilityHint="Opens the expense list"
      onPress={() => router.push('/expenses')}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <View style={[styles.disc, { backgroundColor: p.well }]}>
        <Icon name="coins" size={24} color={p.accent} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.figure, tabular, { color: p.ink }]}>{figure}</Text>
        <Text style={[styles.words, { color: p.muted }]}>{words}</Text>
      </View>
      <Icon name="chevronRight" size={18} color={p.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderRadius: RADIUS.panel, paddingHorizontal: space.m, paddingVertical: space.s, marginBottom: space.l },
  disc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  figure: { fontSize: 28, fontWeight: '500' },
  words: { fontSize: 15 },
});
