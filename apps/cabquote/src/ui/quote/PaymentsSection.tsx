import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { deletePayment } from '../../data/repository';
import { PAY_KIND_LABELS, PAY_LABELS, type Payment } from '../../domain/index.ts';
import { Banner, Button, IconButton, Row, SectionLabel } from '../components';
import { confirm } from '../confirm';
import { money } from '../format';
import { space, tabular, useCabTheme } from '../theme';

export interface PaymentsSectionProps {
  readonly title: string;
  readonly payments: readonly Payment[];
  readonly currency: string;
  /** Label for the button that records a new one, such as "Record deposit". Omit to hide it. */
  readonly recordLabel?: string;
  readonly recordHint?: string;
  readonly onRecord?: () => void;
  readonly canRemove: boolean;
  readonly onChanged: () => Promise<void>;
}

/** Deposits or payments recorded by the owner. They are records only; the app never moves money. */
export function PaymentsSection({ title, payments, currency, recordLabel, recordHint, onRecord, canRemove, onChanged }: PaymentsSectionProps) {
  const { p } = useCabTheme();
  const [error, setError] = useState<string | null>(null);

  const remove = async (payment: Payment) => {
    const label = `${PAY_KIND_LABELS[payment.kind]} of ${money(payment.amountMinor, currency)} on ${payment.date}`;
    if (!(await confirm('Remove this record?', `${label} will be removed and the balance changes. This cannot be undone.`, 'Remove'))) return;
    try {
      await deletePayment(payment.id);
      await onChanged();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This record could not be removed.');
    }
  };

  return (
    <View>
      <SectionLabel icon="coins">{title}</SectionLabel>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {payments.map((pay) => (
        <Row
          key={pay.id}
          title={`${PAY_KIND_LABELS[pay.kind]} · ${PAY_LABELS[pay.method]}`}
          subtitle={pay.note ? `${pay.date} · ${pay.note}` : pay.date}
          accessibilityLabel={`${PAY_KIND_LABELS[pay.kind]}, ${PAY_LABELS[pay.method]}, ${money(pay.amountMinor, currency)}, ${pay.date}`}
          trailing={(
            <View style={styles.trailing}>
              <Text style={[styles.amount, tabular, { color: p.paid }]}>{money(pay.amountMinor, currency)}</Text>
              {canRemove ? <IconButton icon="delete" tone="danger" well={false} label={`Remove ${PAY_KIND_LABELS[pay.kind].toLowerCase()} of ${money(pay.amountMinor, currency)}`} onPress={() => void remove(pay)} /> : null}
            </View>
          )}
        />
      ))}
      {payments.length === 0 ? <Text style={[styles.empty, { color: p.muted }]}>Nothing recorded yet.</Text> : null}
      {onRecord && recordLabel ? <Button kind="quiet" icon="add" label={recordLabel} hint={recordHint} onPress={onRecord} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  trailing: { flexDirection: 'row', alignItems: 'center' },
  amount: { fontSize: 17, fontWeight: '600' },
  empty: { fontSize: 15, paddingVertical: space.s },
});
