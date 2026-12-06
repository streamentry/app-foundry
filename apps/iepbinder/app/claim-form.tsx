import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { createClaim, editClaim } from '../src/data/repository';
import { canEditCharge, formatMinorForEdit, newId, parseClaimForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A therapy claim: what was done, who charged what, when you paid and when to follow up. Provider and service are your own words. */
export default function ClaimForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, activeChild, today, sep } = useApp();
  const existing = id ? records.claims.find((c) => c.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [serviceOn, setServiceOn] = useState<string | null>(existing?.serviceOn ?? today);
  const [provider, setProvider] = useState(existing?.provider ?? '');
  const [service, setService] = useState(existing?.service ?? '');
  const [charged, setCharged] = useState(existing ? formatMinorForEdit(existing.chargedMinor, sep) : '');
  const [paidOn, setPaidOn] = useState<string | null>(existing?.paidOn ?? null);
  const [followUpOn, setFollowUpOn] = useState<string | null>(existing?.followUpOn ?? null);

  if ((id && !existing) || !activeChild) return <Screen><Body>This claim is no longer in your binder.</Body></Screen>;
  const locked = existing ? !canEditCharge(existing) : false;
  const currency = records.settings.currency;

  const submit = () => void save(async () => {
    const built = parseClaimForm({ serviceOn, provider, service, charged, paidOn, followUpOn }, sep, existing?.id ?? newId('c'), existing?.childId ?? activeChild.id, existing ?? null);
    if (existing) await editClaim(built);
    else await createClaim(built);
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the claim" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <DateField label="Service date" value={serviceOn} onChange={setServiceOn} />
      <Field label="Provider" icon="business" value={provider} onChangeText={setProvider} maxLength={60} autoCapitalize="words" placeholder="Clinic or therapist" />
      <Field label="Service" icon="note" value={service} onChangeText={setService} maxLength={80} placeholder="Speech session" help="Your own words. No codes needed." />
      <Field
        label={`Charged (${currency})`}
        icon="money"
        value={charged}
        onChangeText={setCharged}
        keyboardType="decimal-pad"
        maxLength={14}
        editable={!locked}
        help={locked ? 'Locked once a reimbursement is recorded.' : 'What the provider charged you.'}
      />
      <DateField label="Paid to provider" value={paidOn} onChange={setPaidOn} optional />
      <DateField label="Follow up on" value={followUpOn} onChange={setFollowUpOn} optional />
    </Screen>
  );
}
