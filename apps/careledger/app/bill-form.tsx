import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { createBill, saveBillDetails } from '../src/data/repository';
import { canEditDetails, newId, parseBillForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { amountText } from '../src/ui/amountText';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { DateField, Field } from '../src/ui/fields';
import { RecipientChoice } from '../src/ui/RecipientChoice';
import { useFormSave } from '../src/ui/useFormSave';

/** Adds a bill, or edits the details of an open one. The statement is typed in separately. */
export default function BillForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, today, sep } = useApp();
  const existing = id ? records.bills.find((b) => b.id === id) : undefined;
  const newBillId = useRef(newId('b')).current;
  const { error, setError, busy, save } = useFormSave();
  const [recipientId, setRecipientId] = useState<string | null>(existing?.recipientId ?? (records.recipients.length === 1 ? records.recipients[0]?.id ?? null : null));
  const [provider, setProvider] = useState(existing?.provider ?? '');
  const [serviceDate, setServiceDate] = useState<string | null>(existing?.serviceDate ?? today);
  const [receivedDate, setReceivedDate] = useState<string | null>(existing?.receivedDate ?? today);
  const [billed, setBilled] = useState(amountText(existing?.billedMinor, sep));
  const [asked, setAsked] = useState(existing && existing.askedMinor !== existing.billedMinor ? amountText(existing.askedMinor, sep) : '');
  const [dueDate, setDueDate] = useState<string | null>(existing?.dueDate ?? null);

  if (id && (!existing || !canEditDetails(existing.state))) {
    return <Screen><Body>This bill is read-only. Add a note on the bill instead.</Body><Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} /></Screen>;
  }

  const submit = () => void save(async () => {
    const fields = parseBillForm({ recipientId, provider, serviceDate, receivedDate, billed, asked, dueDate }, sep);
    if (existing) await saveBillDetails(existing.id, fields, today);
    else await createBill(newBillId, fields, today);
  }, 'This bill could not be saved.', existing ? undefined : () => { router.back(); router.push(`/bill/${newBillId}`); });

  return (
    <Screen footer={<Button icon="save" label="Save bill" accessibilityLabel="Save the bill" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <RecipientChoice people={records.recipients} value={recipientId} onChange={setRecipientId} />
      <Field label="Provider" icon="medical" value={provider} onChangeText={setProvider} maxLength={80} autoCapitalize="words" autoFocus={!existing} help="The clinic, lab or hospital name on the bill." />
      <DateField label="Service date" value={serviceDate} onChange={setServiceDate} />
      <DateField label="Date it arrived" value={receivedDate} onChange={setReceivedDate} maximumDate={new Date()} />
      <Field label="Billed amount" icon="money" value={billed} onChangeText={setBilled} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
      <Field label="Bill asks for" icon="coins" value={asked} onChangeText={setAsked} keyboardType="decimal-pad" placeholder="Same as billed" maxLength={14} help="The amount you are asked to pay now." />
      <DateField label="Due date (you set this)" value={dueDate} onChange={setDueDate} clearable />
    </Screen>
  );
}
