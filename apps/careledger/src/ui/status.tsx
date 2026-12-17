import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { STATE_LABELS, type BillState, type DeadlineInfo, type DifferenceChipView } from '../domain/index.ts';
import { RADIUS, STATE_ICON, stateColor, useLedgerTheme } from './theme';

/** Bill state as a symbol and a word in a bordered chip. Colour is a hint, never the only signal. */
export function StateChip({ state }: { state: BillState }) {
  const { p } = useLedgerTheme();
  const color = stateColor(p, state);
  return (
    <View accessible accessibilityLabel={`Status: ${STATE_LABELS[state]}`} style={[styles.chip, { borderColor: color }]}>
      <Icon name={STATE_ICON[state]} size={14} color={color} weight="bold" />
      <Text style={[styles.text, { color }]}>{STATE_LABELS[state]}</Text>
    </View>
  );
}

/** Days left on a date the user set: symbol, words and number. 7 days or fewer shows "Soon". */
export function DeadlineChip({ info, what }: { info: DeadlineInfo; what: string }) {
  const { p } = useLedgerTheme();
  const color = info.passed ? p.question : info.soon ? p.waiting : p.muted;
  const word = info.passed ? 'Passed' : info.soon ? 'Soon' : null;
  return (
    <View accessible accessibilityLabel={`${what}: ${info.label}${word ? `, ${word}` : ''}`} style={[styles.chip, { borderColor: color }]}>
      <Icon name={info.passed ? 'overdue' : info.soon ? 'soon' : 'calendar'} size={14} color={color} weight="bold" />
      <Text style={[styles.text, { color }]}>{word ? `${word}: ${info.label}` : info.label}</Text>
    </View>
  );
}

/** How the bill compares with your share on the statement: a symbol, the difference and a word. Never says the bill is wrong. */
export function DifferenceChip({ view }: { view: DifferenceChipView }) {
  const { p } = useLedgerTheme();
  const color = view.kind === 'more' ? p.waiting : view.kind === 'less' ? p.accent : p.settled;
  const icon = view.kind === 'more' ? 'warning' : view.kind === 'less' ? 'info' : 'ok';
  return (
    <View accessible accessibilityLabel={view.spoken} style={[styles.chip, { borderColor: color }]}>
      <Icon name={icon} size={14} color={color} weight="bold" />
      <Text style={[styles.text, { color }]}>{view.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontSize: 13, fontWeight: '700' },
});
