import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveCustomer } from '../src/data/repository';
import { parseCustomerForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Edits a customer's contact details. Existing invoices keep the details they were issued with. */
export default function CustomerForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records } = useApp();
  const existing = records.customers.find((c) => c.id === id);
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');

  if (!existing) return <Screen><Body>This customer is no longer in your records.</Body></Screen>;

  const submit = () => void save(async () => {
    await saveCustomer(parseCustomerForm({ name, phone, email, address }, existing.id));
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the customer" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Name" icon="person" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" />
      <Field label="Phone" icon="call" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={40} />
      <Field label="Email" icon="message" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={120} />
      <Field label="Address" icon="location" value={address} onChangeText={setAddress} multiline maxLength={200} />
      <Body muted>Invoices already made keep the details they were issued with.</Body>
    </Screen>
  );
}
