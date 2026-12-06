import { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BalanceEntry } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState, IconButton, Row } from '../src/ui/components';
import { dateText, money } from '../src/ui/format';
import { serif, space, useBorderTheme } from '../src/ui/theme';

export default function AccountScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records } = useApp();
  const { p } = useBorderTheme();
  const insets = useSafeAreaInsets();
  const account = records.accounts.find((a) => a.id === id);
  const entries = useMemo(() => records.entries.filter((e) => e.accountId === id).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)), [records.entries, id]);
  if (!account) return <View style={[styles.fill, { backgroundColor: p.canvas }]}><EmptyState icon="warning" title="Account not found" /></View>;
  const add = () => router.push({ pathname: '/entry-form', params: { accountId: account.id } });
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <Stack.Screen options={{ title: account.label, headerRight: () => <IconButton well={false} icon="edit" label="Edit account" onPress={() => router.push({ pathname: '/account-form', params: { id: account.id } })} /> }} />
      <FlashList
        data={entries}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={<Text style={[serif, styles.head, { color: p.ink }]}>{`${account.currency} balances you entered`}</Text>}
        renderItem={({ item }: { item: BalanceEntry }) => (
          <Row
            icon="money"
            title={money(item.balanceMinor, account.currency)}
            subtitle={dateText(item.date)}
            hint="Opens this balance to edit it"
            onPress={() => router.push({ pathname: '/entry-form', params: { accountId: account.id, id: item.id } })}
          />
        )}
        ListEmptyComponent={<EmptyState icon="money" title="No balances yet"><Button icon="add" label="Add balance" accessibilityLabel="Add a balance" onPress={add} /></EmptyState>}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l }}
      />
      {entries.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Add balance" accessibilityLabel="Add a balance" onPress={add} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { fontSize: 18, fontWeight: '700', marginBottom: space.s },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
