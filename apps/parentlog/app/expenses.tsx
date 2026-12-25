import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Icon, type IconName } from '@foundry/icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { expenseGroup, expenseStatusGroups, type ExpenseEntry, type ExpenseGroup } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState } from '../src/ui/components';
import { Chip } from '../src/ui/fields';
import { ExpenseRow } from '../src/ui/ExpenseRow';
import { money, plural } from '../src/ui/format';
import { balanceWords } from '../src/ui/timeline/BalanceRow';
import { RADIUS, space, tabular, useLogTheme } from '../src/ui/theme';

const GROUP_WORDS: Record<ExpenseGroup, string> = { OWED: 'Owed', REQUESTED: 'Requested', DISPUTED: 'Disputed', CLOSED: 'Closed' };
// Same glyphs as the expense rows (src/ui/status.ts); Closed covers Settled and Waived.
const GROUP_ICONS: Record<ExpenseGroup, IconName> = { OWED: 'coins', REQUESTED: 'bell', DISPUTED: 'warning', CLOSED: 'done' };

export default function Expenses() {
  const { p } = useLogTheme();
  const insets = useSafeAreaInsets();
  const { entries, balance, records } = useApp();
  const { settings } = records;
  const groups = useMemo(() => expenseStatusGroups(entries), [entries]);
  const [filter, setFilter] = useState<ExpenseGroup | null>(null);
  const activeFilter = groups.some((g) => g.group === filter) ? filter : null;
  const expenses = useMemo(
    () => entries.filter((e): e is ExpenseEntry => e.kind === 'expense' && (activeFilter === null || (e.withdrawn === null && expenseGroup(e) === activeFilter))),
    [entries, activeFilter],
  );
  const header = (
    <>
    <View style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]} accessible accessibilityLabel={`${balanceWords(balance, settings.otherParentLabel)}, ${money(Math.abs(balance.netMinor), settings.currency)}`}>
      <View style={[styles.disc, { backgroundColor: p.well }]}><Icon name="coins" size={30} color={p.accent} /></View>
      <View style={styles.heroText}>
        <Text style={[styles.figure, tabular, { color: p.ink }]}>{money(Math.abs(balance.netMinor), settings.currency)}</Text>
        <Text style={[styles.words, { color: p.muted }]}>{balanceWords(balance, settings.otherParentLabel)}</Text>
        {balance.disputedMinor > 0 ? (
          <View style={styles.disputed}>
            <Icon name="warning" size={16} color={p.late} weight="semibold" />
            <Text style={[styles.words, { color: p.late }]}>{`${money(balance.disputedMinor, settings.currency)} disputed`}</Text>
          </View>
        ) : null}
      </View>
    </View>
    {groups.length >= 2 ? (
      <View accessibilityRole="radiogroup" accessibilityLabel="Filter expenses" style={styles.chips}>
        {groups.map((g) => (
          <Chip
            key={g.group}
            label={`${GROUP_WORDS[g.group]} ${g.count}`}
            icon={GROUP_ICONS[g.group]}
            hint={`${plural(g.count, 'expense', 'expenses')}, ${money(g.amountMinor, settings.currency)}`}
            on={activeFilter === g.group}
            onPress={() => setFilter(activeFilter === g.group ? null : g.group)}
          />
        ))}
      </View>
    ) : null}
    </>
  );
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={expenses}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <ExpenseRow entry={item} settings={settings} onPress={() => router.push({ pathname: '/entry/[id]', params: { id: item.id } })} />}
        ListHeaderComponent={header}
        ListEmptyComponent={(
          <EmptyState icon="receipt" title="No expenses yet">
            <Button icon="add" label="Log expense" accessibilityLabel="Log an expense" onPress={() => router.push('/expense-form')} />
          </EmptyState>
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: insets.bottom + space.xl }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.l },
  disc: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  heroText: { flex: 1, gap: 2 },
  figure: { fontSize: 28, fontWeight: '500' },
  words: { fontSize: 16 },
  disputed: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.m },
});
