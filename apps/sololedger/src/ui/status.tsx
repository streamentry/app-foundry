import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { EntryStatus, QuarterStatus } from '../domain/index.ts';
import { RADIUS, useLedgerTheme } from './theme';

function Chip({ icon, word, color, spoken }: { icon: IconName; word: string; color: string; spoken: string }) {
  return (
    <View accessible accessibilityLabel={spoken} style={[styles.chip, { borderColor: color }]}>
      <Icon name={icon} size={14} color={color} weight="bold" />
      <Text style={[styles.text, { color }]}>{word.toUpperCase()}</Text>
    </View>
  );
}

/** Quarter status as a symbol and a word. Colour is a hint, never the only signal. */
export function QuarterChip({ status }: { status: QuarterStatus }) {
  const { p } = useLedgerTheme();
  return status === 'closed'
    ? <Chip icon="locked" word="Closed" color={p.taxDue} spoken="Quarter status: Closed" />
    : <Chip icon="calendar" word="Open" color={p.income} spoken="Quarter status: Open" />;
}

export function EntryChip({ status }: { status: EntryStatus }) {
  const { p } = useLedgerTheme();
  return status === 'void'
    ? <Chip icon="void" word="Void" color={p.void} spoken="Entry status: Void" />
    : <Chip icon="ok" word="Active" color={p.income} spoken="Entry status: Active" />;
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700', letterSpacing: 0.9 },
});
