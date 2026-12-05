import { useState } from 'react';
import { addClaim } from '../src/data/repository';
import { newId, parseClaimForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { ClientCodePicker } from '../src/ui/ClientCodePicker';
import { DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A claim starts as SUBMITTED. Amounts are whole cents. */
export default function ClaimForm() {
  const { home, today, sep } = useApp();
  const { error, setError, busy, save } = useFormSave();
  const [code, setCode] = useState(home.recentCodes[0] ?? '');
  const [payer, setPayer] = useState('');
  const [amount, setAmount] = useState('');
  const [service, setService] = useState<string | null>(today);
  const [submitted, setSubmitted] = useState<string | null>(today);

  const submit = () => void save(async () => {
    await addClaim(parseClaimForm({ dateOfService: service, clientCode: code, payer, amount, submittedOn: submitted }, newId('c'), sep));
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the claim" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <ClientCodePicker value={code} recent={home.recentCodes} onChange={setCode} />
      <Field label="Payer" icon="business" value={payer} onChangeText={setPayer} maxLength={80} help="Your own label for the payer." />
      <Field label={`Amount (${home.settings.currency})`} icon="money" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
      <DateField label="Date of service" value={service} onChange={setService} />
      <DateField label="Submitted" value={submitted} onChange={setSubmitted} />
    </Screen>
  );
}
