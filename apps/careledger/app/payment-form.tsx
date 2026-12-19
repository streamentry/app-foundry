import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { advanceBill } from '../src/data/repository';
import { moveMessage, parsePaymentForm, PAY_LABELS, PAY_METHODS, type PayMethod } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Records a payment the family made elsewhere, then marks the bill Paid. A record only: the app moves no money. */
export default function PaymentForm() {
  const { billId } = useLocalSearchParams<{ billId: string }>();
  const { records, today, sep } = useApp();
  const bill = records.bills.find((b) => b.id === billId);
  const { error, setError, busy, save } = useFormSave();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState<string | null>(today);
  const [method, setMethod] = useState<PayMethod>('check');
  const [note, setNote] = useState('');

  if (!bill || bill.state !== 'pay') return <Screen><Body>This bill is not waiting to be paid.</Body></Screen>;

  const submit = () => void save(async () => {
    const payment = parsePaymentForm({ amount, date, method, note }, sep);
    await advanceBill(bill.id, 'paid', { payment }, today);
    AccessibilityInfo.announceForAccessibility(moveMessage('paid'));
  });

  return (
    <Screen footer={<Button icon="save" label="Save payment" accessibilityLabel="Save the payment record and mark the bill paid" onPress={submit} disabled={busy} />}>
      <Body muted>A record of a payment you made elsewhere. CareLedger moves no money. A paid bill is read-only.</Body>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Amount" icon="money" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} autoFocus />
      <DateField label="Date paid" value={date} onChange={setDate} maximumDate={new Date()} />
      <Choice label="Method" options={PAY_METHODS} labels={PAY_LABELS} value={method} onChange={setMethod} />
      <Field label="Note" icon="note" value={note} onChangeText={setNote} multiline maxLength={200} help="Check number or the last digits only." />
    </Screen>
  );
}
