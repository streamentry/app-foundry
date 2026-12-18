import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { LEAN_WORDS, positionLean, quarterEnd, quarterLabel, quarterStatus, type QuarterEvent, type QuarterTotals } from '../domain/index.ts';
import { money, shortDate, spoken } from './format';
import { useReduceMotion } from './motion';
import { QuarterChip } from './status';
import { microLabel, mono, space, useLedgerTheme } from './theme';
import { useCountedValue } from './useCountedValue';
import { ZigZag } from './ZigZag';

interface Props {
  readonly start: string;
  readonly fiscalStartMonth: number;
  readonly totals: QuarterTotals;
  readonly events: readonly QuarterEvent[];
  readonly currency: string;
  readonly onPress: () => void;
}

/** The pinned quarter position: income, expenses and the tax position, counting to new values when an entry is saved. */
export function QuarterHeader({ start, fiscalStartMonth, totals, events, currency, onPress }: Props) {
  const { p } = useLedgerTheme();
  const reduce = useReduceMotion();
  const income = useCountedValue(totals.incomeNetMinor, reduce);
  const expenses = useCountedValue(totals.expenseNetMinor, reduce);
  const position = useCountedValue(totals.taxPositionMinor, reduce);
  const label = quarterLabel(start, fiscalStartMonth);
  const lean = positionLean(totals.taxPositionMinor);
  const leanIcon = lean === 'collected' ? 'chevronUp' : lean === 'paid' ? 'chevronDown' : 'scale';
  const spokenLabel = `${label}. Income ${spoken(totals.incomeNetMinor, currency)}. Expenses ${spoken(totals.expenseNetMinor, currency)}. Tax collected minus paid ${spoken(totals.taxPositionMinor, currency)}, ${LEAN_WORDS[lean].toLowerCase()}.`;
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={spokenLabel} accessibilityHint="Opens the quarter" onPress={onPress} style={[styles.panel, { backgroundColor: p.panel, borderBottomColor: p.ink }]}>
        <View style={styles.titleRow}>
          <Icon name="calendar" size={18} color={p.accent} weight="semibold" />
          <Text style={[microLabel, styles.title, { color: p.muted }]}>{`${label} · ${shortDate(start)} to ${shortDate(quarterEnd(start))}`}</Text>
          <QuarterChip status={quarterStatus(events, start)} />
        </View>
        <View style={styles.pair}>
          <Figure label="Income" value={money(income, currency)} color={p.income} />
          <Figure label="Expenses" value={money(-expenses, currency)} color={p.expense} />
        </View>
        <Text style={[microLabel, { color: p.muted }]}>Tax position</Text>
        <Text style={[mono, styles.position, { color: position > 0 ? p.taxDue : p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{money(position, currency)}</Text>
        <View style={styles.leanRow}>
          <Icon name={leanIcon} size={14} color={totals.taxPositionMinor > 0 ? p.taxDue : p.ink} weight="semibold" />
          <Text style={[styles.caption, { color: p.muted }]}>{`${LEAN_WORDS[lean]}, for your records`}</Text>
        </View>
      </Pressable>
      <ZigZag color={p.canvas} />
    </View>
  );
}

function Figure({ label, value, color }: { label: string; value: string; color: string }) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.figure}>
      <Text style={[microLabel, { color: p.muted }]}>{label}</Text>
      <Text style={[mono, styles.small, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { paddingHorizontal: 20, paddingTop: space.m, paddingBottom: space.m, borderBottomWidth: 2, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.s },
  title: { flex: 1, flexShrink: 1 },
  pair: { flexDirection: 'row', gap: space.l, marginBottom: space.s },
  figure: { flex: 1 },
  small: { fontSize: 17, fontWeight: '600' },
  position: { fontSize: 30, lineHeight: 36, fontWeight: '700', textAlign: 'auto' },
  caption: { fontSize: 13, lineHeight: 18 },
  leanRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
});
