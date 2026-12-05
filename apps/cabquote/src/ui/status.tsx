import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { INVOICE_STATUS_LABELS, JOB_STATUS_LABELS, type InvoiceStatus, type JobStatus } from '../domain/index.ts';
import { INVOICE_ICON, JOB_ICON, jobColor, RADIUS, useCabTheme } from './theme';

/** Status as a symbol and a word in a bordered chip. Colour is a hint, never the only signal. */
export function StatusChip({ status }: { status: JobStatus }) {
  const { p } = useCabTheme();
  const color = jobColor(p, status);
  return (
    <View accessible accessibilityLabel={`Status: ${JOB_STATUS_LABELS[status]}`} style={[styles.chip, { borderColor: color }]}>
      <Icon name={JOB_ICON[status]} size={14} color={color} weight="bold" />
      <Text style={[styles.text, { color }]}>{JOB_STATUS_LABELS[status].toUpperCase()}</Text>
    </View>
  );
}

export function InvoiceChip({ status }: { status: InvoiceStatus }) {
  const { p } = useCabTheme();
  const color = status === 'paid' ? p.paid : status === 'void' ? p.void : p.owed;
  return (
    <View accessible accessibilityLabel={`Status: ${INVOICE_STATUS_LABELS[status]}`} style={[styles.chip, { borderColor: color }]}>
      <Icon name={INVOICE_ICON[status]} size={14} color={color} weight="bold" />
      <Text style={[styles.text, { color }]}>{INVOICE_STATUS_LABELS[status].toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700', letterSpacing: 0.9 },
});
