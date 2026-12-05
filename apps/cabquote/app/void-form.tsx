import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveQuote, voidInvoiceRecord } from '../src/data/repository';
import { formatQuoteLabel, voidQuote } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Voiding needs a reason. The number stays on record and can never be reused. */
export default function VoidForm() {
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  const { records, today } = useApp();
  const { error, setError, busy, save } = useFormSave();
  const [reason, setReason] = useState('');
  const quote = kind === 'quote' ? records.quotes.find((q) => q.id === id) : undefined;
  const invoice = kind === 'invoice' ? records.invoices.find((i) => i.id === id) : undefined;
  const label = quote ? formatQuoteLabel(quote.number) : invoice?.label;

  if (!label) return <Screen><Body>This record is no longer available.</Body></Screen>;

  const submit = async () => {
    if (!reason.trim()) { setError('Enter a reason'); return; }
    if (!(await confirm(`Void ${label}?`, `The number ${label} stays on record and is never reused. This cannot be undone.`, 'Void'))) return;
    await save(async () => {
      const record = { on: today, reason };
      if (quote) await saveQuote(voidQuote(quote, record, records.payments));
      else if (invoice) await voidInvoiceRecord(invoice.id, record);
    });
  };

  return (
    <Screen footer={<Button kind="danger" icon="void" label="Void" accessibilityLabel={`Void ${label}`} onPress={() => void submit()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${label} stays visible as void. Say why.`}</Body>
      <Field label="Reason" icon="note" value={reason} onChangeText={setReason} multiline maxLength={200} autoFocus />
    </Screen>
  );
}
