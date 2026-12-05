import { Linking, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import { formatQuoteLabel, type Customer, type JobStatus, type Quote } from '../../domain/index.ts';
import { IconButton } from '../components';
import { StatusChip } from '../status';
import { RADIUS, space, useCabTheme } from '../theme';

const digits = (phone: string): string => phone.replace(/[^\d+]/g, '');

/** Number, status chip, customer with call and text keys, job address and title. The receipt symbol anchors the screen. */
export function QuoteHeader({ quote, customer, status }: { quote: Quote; customer: Customer | undefined; status: JobStatus }) {
  const { p } = useCabTheme();
  const phone = customer ? digits(customer.phone) : '';
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.top}>
        <View style={[styles.disc, { backgroundColor: p.well }]}>
          <Icon name="receipt" size={26} color={p.accent} />
        </View>
        <View style={styles.id}>
          <Text accessibilityRole="header" style={[styles.number, { color: p.ink }]}>{formatQuoteLabel(quote.number)}</Text>
          <StatusChip status={status} />
        </View>
      </View>
      {quote.title ? <Text style={[styles.title, { color: p.ink }]}>{quote.title}</Text> : null}
      <View style={styles.personRow}>
        <View style={styles.person}>
          <Text style={[styles.name, { color: p.ink }]}>{customer?.name ?? 'Customer'}</Text>
          {quote.jobAddress ? <Text style={[styles.sub, { color: p.muted }]}>{quote.jobAddress}</Text> : null}
        </View>
        {phone ? <IconButton icon="call" label={`Call ${customer?.name ?? 'customer'}`} onPress={() => void Linking.openURL(`tel:${phone}`).catch(() => undefined)} /> : null}
        {customer ? <IconButton icon="edit" label="Edit customer" onPress={() => router.push({ pathname: '/customer-form', params: { id: customer.id } })} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, gap: space.s },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  disc: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  id: { flex: 1, gap: space.xs },
  number: { fontSize: 24, fontWeight: '700' },
  title: { fontSize: 17, fontWeight: '600' },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  person: { flex: 1 },
  name: { fontSize: 17 },
  sub: { fontSize: 14, lineHeight: 20 },
});
