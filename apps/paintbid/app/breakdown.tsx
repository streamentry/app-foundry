import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { explainRoom, explainTotals, quoteLabel, roomPricing } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Body, Screen, SectionLabel } from '../src/ui/components';
import { money } from '../src/ui/format';
import { fonts, MIN_TARGET, space, tabular, useBidTheme } from '../src/ui/theme';

/** Every figure with the formula one tap away. */
export default function Breakdown() {
  const { p } = useBidTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { quotes, sep } = useRecords();
  const [open, setOpen] = useState<string | null>('Total');
  const quote = quotes.find((q) => q.id === id);
  if (!quote) return <Screen><Body>This quote no longer exists.</Body></Screen>;
  const rows = [
    ...quote.rooms.map((r) => ({ label: r.name, value: money(roomPricing(r, quote).total, quote.currency), formula: explainRoom(r, quote, sep).map((l) => `${l.label} ${l.value}: ${l.formula}`).join('\n') })),
  ];
  const totals = explainTotals(quote, sep);
  const section = (title: string, list: readonly { label: string; value: string; formula: string }[]) => (
    <>
      <SectionLabel>{title}</SectionLabel>
      {list.map((l) => {
        const key = `${title}:${l.label}`;
        const on = open === key || (title === 'Totals' && open === l.label);
        return (
          <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${l.label}: ${l.value}`} accessibilityHint="Shows the formula" accessibilityState={{ expanded: on }}
            onPress={() => setOpen(on ? null : title === 'Totals' ? l.label : key)} style={[styles.row, { borderBottomColor: p.rule }]}>
            <View style={styles.head}>
              <Text style={[styles.label, { color: p.ink }]}>{l.label}</Text>
              <Text style={[styles.value, tabular, { color: p.ink }]}>{l.value}</Text>
              <Icon name={on ? 'chevronUp' : 'chevronDown'} size={16} color={p.muted} />
            </View>
            {on ? <Text style={[styles.formula, tabular, { color: p.muted }]}>{l.formula}</Text> : null}
          </Pressable>
        );
      })}
    </>
  );
  return (
    <Screen>
      <Body muted>{`${quoteLabel(quote)}, ${quote.customerName}. Tap a figure for its formula.`}</Body>
      {section('Totals', totals)}
      {rows.length ? section('Rooms', rows) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 4, borderBottomWidth: 1, paddingVertical: space.s, justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  label: { flex: 1, fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  value: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  formula: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
});
