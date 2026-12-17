import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_LABELS, dateLabel, monthExpenses, monthLabel, monthOf, monthTotal, payerTotals, shiftMonth, type Category } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState, IconButton, Row, SectionLabel } from '../src/ui/components';
import { money } from '../src/ui/format';
import { PayerBars } from '../src/ui/PayerBars';
import { space, tabular, useLedgerTheme } from '../src/ui/theme';
import type { IconName } from '@foundry/icons';

const CATEGORY_ICON: Readonly<Record<Category, IconName>> = { transport: 'truck', supplies: 'cart', pharmacy: 'medical', homeHelp: 'home', other: 'tag' };

export default function Expenses() {
  const { p } = useLedgerTheme();
  const insets = useSafeAreaInsets();
  const { records, today } = useApp();
  const [month, setMonth] = useState(monthOf(today));
  const currency = records.settings.currency;
  const total = useMemo(() => monthTotal(records.expenses, month), [records.expenses, month]);
  const payers = useMemo(() => payerTotals(records.expenses, month), [records.expenses, month]);
  const list = useMemo(() => monthExpenses(records.expenses, month), [records.expenses, month]);
  const add = () => router.push('/expense-form');

  const header = (
    <View>
      <View style={styles.monthRow}>
        <IconButton icon="chevronLeft" label="Previous month" onPress={() => setMonth(shiftMonth(month, -1))} />
        <Text accessibilityRole="header" accessibilityLabel={monthLabel(month)} style={[styles.month, { color: p.ink }]}>{monthLabel(month)}</Text>
        <IconButton icon="chevronRight" label="Next month" onPress={() => setMonth(shiftMonth(month, 1))} />
      </View>
      <View accessible accessibilityLabel={`Month total: ${money(total, currency)}`} style={styles.totalBlock}>
        <Text style={[styles.cap, { color: p.muted }]}>Month total</Text>
        <Text style={[tabular, styles.total, { color: p.ink }]}>{money(total, currency)}</Text>
      </View>
      {payers.length > 0 ? <PayerBars payers={payers} currency={currency} /> : null}
      {list.length > 0 ? <SectionLabel icon="list">Expenses</SectionLabel> : null}
    </View>
  );

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={list}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon="money" title="No expenses this month"><Button icon="add" label="Add expense" accessibilityLabel="Add an expense" onPress={add} /></EmptyState>}
        renderItem={({ item }) => (
          <Row
            icon={CATEGORY_ICON[item.category]}
            title={`${CATEGORY_LABELS[item.category]} - ${money(item.amountMinor, currency)}`}
            subtitle={[dateLabel(item.date), item.paidBy ? `Paid by ${item.paidBy}` : '', item.note].filter(Boolean).join(' - ')}
            hint="Opens the expense"
            onPress={() => router.push({ pathname: '/expense-form', params: { id: item.id } })}
          />
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l }}
      />
      {list.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Add expense" accessibilityLabel="Add an expense" onPress={add} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.s },
  month: { fontSize: 20, fontWeight: '700' },
  totalBlock: { marginBottom: space.l },
  cap: { fontSize: 13, fontWeight: '600' },
  total: { fontSize: 28, fontWeight: '700' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
