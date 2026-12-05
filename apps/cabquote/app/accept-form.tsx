import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveQuote } from '../src/data/repository';
import { ACCEPT_LABELS, ACCEPT_METHODS, acceptQuote, formatQuoteLabel, parseAcceptForm, type AcceptMethod } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** The customer's yes as a record: who, when, how. It is not an electronic signature and is never described as binding. */
export default function AcceptForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, today } = useApp();
  const quote = records.quotes.find((q) => q.id === id);
  const customer = records.customers.find((c) => c.id === quote?.customerId);
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(customer?.name ?? '');
  const [date, setDate] = useState<string | null>(today);
  const [method, setMethod] = useState<AcceptMethod>('inPerson');
  const [note, setNote] = useState('');

  if (!quote || quote.status !== 'sent') return <Screen><Body>Only a sent quote can be accepted.</Body></Screen>;

  const submit = () => void save(async () => {
    await saveQuote(acceptQuote(quote, parseAcceptForm({ name, date, method, note }), today));
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel={`Save the acceptance record for ${formatQuoteLabel(quote.number)}`} onPress={submit} disabled={busy} />}>
      <Body muted>Acceptance record — not an electronic signature</Body>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Accepted by" icon="person" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" />
      <DateField label="Date accepted" value={date} onChange={setDate} maximumDate={new Date()} />
      <Choice label="How" options={ACCEPT_METHODS} labels={ACCEPT_LABELS} value={method} onChange={setMethod} />
      <Field label="Note" icon="note" value={note} onChangeText={setNote} multiline maxLength={200} placeholder="What the customer said" />
    </Screen>
  );
}
