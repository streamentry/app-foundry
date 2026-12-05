import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveQuote } from '../src/data/repository';
import { formatMinorForEdit, formatRatePercent, parseDetailsForm, toEditText, updateDraft } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field, Toggle } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Job address, title, discount, an optional user-entered tax rate and notes, for a draft only. */
export default function QuoteDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, sep } = useApp();
  const quote = records.quotes.find((q) => q.id === id);
  const { error, setError, busy, save } = useFormSave();
  const [address, setAddress] = useState(quote?.jobAddress ?? '');
  const [title, setTitle] = useState(quote?.title ?? '');
  const [discount, setDiscount] = useState(quote && quote.discountMinor > 0 ? formatMinorForEdit(quote.discountMinor, sep) : '');
  const [taxOn, setTaxOn] = useState((quote?.taxBps ?? 0) > 0);
  const [taxRate, setTaxRate] = useState(quote && quote.taxBps > 0 ? toEditText(formatRatePercent(quote.taxBps), sep) : '');
  const [notes, setNotes] = useState(quote?.notes ?? '');

  if (!quote || quote.status !== 'draft') {
    return <Screen><Body>Only a draft quote can be changed. Make a copy to start a new one.</Body></Screen>;
  }

  const submit = () => void save(async () => {
    const { discountMinor, taxBps } = parseDetailsForm({ discount, taxOn, taxRate }, sep);
    await saveQuote(updateDraft(quote, { jobAddress: address, title, discountMinor, taxBps, notes }));
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save changes" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Job address" icon="location" value={address} onChangeText={setAddress} maxLength={200} />
      <Field label="Job" icon="wrench" value={title} onChangeText={setTitle} maxLength={80} />
      <Field label="Discount" icon="tag" value={discount} onChangeText={setDiscount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
      <Toggle label="Add tax" value={taxOn} onChange={setTaxOn} help="Off by default. If you turn it on, the rate is the one you enter." />
      {taxOn ? <Field label="Tax rate (%)" icon="number" value={taxRate} onChangeText={setTaxRate} keyboardType="decimal-pad" placeholder="Rate you enter" maxLength={6} /> : null}
      <Field label="Notes" icon="note" value={notes} onChangeText={setNotes} multiline maxLength={1000} />
    </Screen>
  );
}
