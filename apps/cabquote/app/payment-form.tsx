import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { addPayment } from '../src/data/repository';
import {
  balanceMinor, newId, PAY_KIND_LABELS, PAY_LABELS, PAY_METHODS, paidMinor, parsePaymentForm, quoteTotals, type PayKind, type PayMethod,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateField, Field } from '../src/ui/fields';
import { money } from '../src/ui/format';
import { useFormSave } from '../src/ui/useFormSave';

/** Records a deposit (before the invoice) or a payment (on an invoice). A record only: nothing here moves money. */
export default function PaymentForm() {
  const { quoteId, kind } = useLocalSearchParams<{ quoteId: string; kind?: string }>();
  const { records, today, sep } = useApp();
  const quote = records.quotes.find((q) => q.id === quoteId);
  const invoice = records.invoices.find((i) => i.quoteId === quoteId);
  const payKind: PayKind = kind === 'payment' ? 'payment' : 'deposit';
  const { error, setError, busy, save } = useFormSave();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState<string | null>(today);
  const [method, setMethod] = useState<PayMethod>('cash');
  const [note, setNote] = useState('');

  if (!quote) return <Screen><Body>This quote is no longer in your records.</Body></Screen>;
  const currency = records.settings.currency;
  const balance = invoice ? balanceMinor(invoice, records.payments) : quoteTotals(quote).totalMinor - paidMinor(records.payments, quote.id);
  const word = PAY_KIND_LABELS[payKind];

  const submit = () => void save(async () => {
    const payment = parsePaymentForm({ amount, date, method, note }, { id: newId('p'), quoteId: quote.id, invoiceId: payKind === 'payment' ? invoice?.id ?? null : null, kind: payKind }, sep);
    await addPayment(payment, today);
  });

  return (
    <Screen footer={<Button icon="save" label={`Save ${word.toLowerCase()}`} accessibilityLabel={`Save the ${word.toLowerCase()} record`} onPress={submit} disabled={busy} />}>
      <Body muted>{`Balance still owed: ${money(balance, currency)}. This is a record only. CabQuote does not move money.`}</Body>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Amount" icon="money" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} autoFocus />
      <DateField label="Date received" value={date} onChange={setDate} maximumDate={new Date()} />
      <Choice label="Method" options={PAY_METHODS} labels={PAY_LABELS} value={method} onChange={setMethod} />
      <Field label="Note" icon="note" value={note} onChangeText={setNote} multiline maxLength={200} />
    </Screen>
  );
}
