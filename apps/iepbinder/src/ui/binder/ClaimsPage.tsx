import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { useApp } from '../../state/AppState';
import { Button } from '../components';
import { money, plural } from '../format';
import { ClaimRow } from '../rows/BinderRows';
import { RADIUS, SERIF, space, tabular, useBinderTheme } from '../theme';
import { ListPage } from './ListPage';

function OpenTotal({ minor, count, currency }: { minor: number; count: number; currency: string }) {
  const { p } = useBinderTheme();
  const text = money(minor, currency);
  return (
    <View accessible accessibilityLabel={`Open claims: ${text}, ${plural(count, 'claim', 'claims')}`} style={[styles.total, { backgroundColor: p.tabClaims, borderColor: p.rule }]}>
      <Icon name="coins" size={28} color={p.ink} />
      <View>
        <Text style={[styles.label, { color: p.muted }]}>Waiting on reimbursement</Text>
        <Text style={[styles.value, tabular, { color: p.ink }]}>{text}</Text>
      </View>
    </View>
  );
}

export function ClaimsPage() {
  const { binder, records, today } = useApp();
  const currency = records.settings.currency;
  const f = binder.figures;
  return (
    <ListPage
      title="Claims"
      data={binder.claims}
      keyOf={(c) => c.id}
      extraData={`${currency}|${today}`}
      render={(c) => <ClaimRow claim={c} currency={currency} today={today} onPress={() => router.push(`/claim/${c.id}`)} />}
      emptyIcon="receipt"
      emptyTitle="No claims yet"
      addLabel="Add claim"
      addA11y="Add a therapy claim"
      onAdd={() => router.push('/claim-form')}
      header={binder.claims.length > 0 ? (
        <View>
          <OpenTotal minor={f.claimsOpenMinor} count={f.claimsOpenCount} currency={currency} />
          <Button kind="quiet" icon="document" label="Claims PDF" accessibilityLabel="Make a claims table PDF for a date range" onPress={() => router.push('/claims-report')} />
        </View>
      ) : null}
    />
  );
}

const styles = StyleSheet.create({
  total: { flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderRadius: RADIUS.panel, padding: space.m },
  label: { fontSize: 13, fontWeight: '600' },
  value: { fontSize: 30, fontFamily: SERIF, fontWeight: '700' },
});
