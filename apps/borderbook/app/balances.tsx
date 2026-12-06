import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { formatRate, yearBalances, yearOf } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { BalanceSummary } from '../src/ui/BalanceSummary';
import { Button, EmptyState, IconButton, Row, Screen, SectionLabel } from '../src/ui/components';
import { dateText, money } from '../src/ui/format';
import { serif, space, useBorderTheme } from '../src/ui/theme';

export default function Balances() {
  const { records, today, sep } = useApp();
  const { p } = useBorderTheme();
  const [year, setYear] = useState(() => yearOf(today));
  const { settings } = records;
  const home = settings.homeCurrency;
  const y = useMemo(
    () => yearBalances(records.accounts, records.entries, records.rates, home, settings.thresholdMinor, year),
    [records.accounts, records.entries, records.rates, home, settings.thresholdMinor, year],
  );
  const addAccount = <Button icon="add" label="Add account" accessibilityLabel="Add an account" onPress={() => router.push('/account-form')} />;
  const rates = records.rates.filter((r) => r.year === year);

  return (
    <Screen footer={records.accounts.length > 0 ? addAccount : undefined}>
      <View style={styles.header}>
        <IconButton icon="chevronLeft" label={`Show ${year - 1}`} onPress={() => setYear(year - 1)} />
        <Text accessibilityRole="header" style={[serif, styles.year, { color: p.ink }]}>{String(year)}</Text>
        <IconButton icon="chevronRight" label={`Show ${year + 1}`} onPress={() => setYear(year + 1)} />
      </View>
      {records.accounts.length === 0 ? <EmptyState icon="money" title="No accounts yet">{addAccount}</EmptyState> : (
        <>
          <BalanceSummary y={y} home={home} />
          <Button
            kind="quiet"
            icon="scale"
            label={settings.thresholdMinor === null ? 'Set threshold' : 'Edit threshold'}
            accessibilityLabel={settings.thresholdMinor === null ? 'Set a threshold amount' : 'Edit your threshold amount'}
            onPress={() => router.push('/threshold-form')}
          />
          <SectionLabel icon="card">Accounts</SectionLabel>
          {y.rows.map((r) => (
            <Row
              key={r.account.id}
              icon="money"
              title={r.account.label}
              subtitle={r.high ? `High ${money(r.high.balanceMinor, r.account.currency)} on ${dateText(r.high.date)}` : `No balances in ${year}`}
              onPress={() => router.push({ pathname: '/account', params: { id: r.account.id } })}
              trailing={r.missingRate ? <Text style={[styles.warn, { color: p.near }]}>Needs rate</Text> : r.convertedMinor !== null && r.account.currency !== home
                ? <Text style={[styles.conv, { color: p.muted }]}>{money(r.convertedMinor, home)}</Text> : <Text style={[styles.conv, { color: p.muted }]}>{r.account.currency}</Text>}
            />
          ))}
          <SectionLabel icon="swap">{`Rates for ${year}`}</SectionLabel>
          {rates.map((r) => (
            <Row
              key={r.currency}
              icon="swap"
              title={`1 ${r.currency} = ${formatRate(r.rateMicros, sep)} ${home}`}
              subtitle="You set this"
              onPress={() => router.push({ pathname: '/rate-form', params: { year: String(r.year), currency: r.currency } })}
            />
          ))}
          <Button kind="quiet" icon="add" label="Add rate" accessibilityLabel={`Add an exchange rate for ${year}`} onPress={() => router.push({ pathname: '/rate-form', params: { year: String(year) } })} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m },
  year: { fontSize: 24, fontWeight: '700', minWidth: 64, textAlign: 'center' },
  warn: { fontSize: 13, fontWeight: '700' },
  conv: { fontSize: 14 },
});
