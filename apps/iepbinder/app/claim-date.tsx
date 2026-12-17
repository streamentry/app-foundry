import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { changeClaim } from '../src/data/repository';
import { claimSubmittedMessage } from '../src/domain/announce.ts';
import { resubmitClaim, submitClaim } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { DateField } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Records the day you submitted, or resubmitted, a claim. It does not send anything. */
export default function ClaimDate() {
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: string }>();
  const { records, today } = useApp();
  const claim = records.claims.find((c) => c.id === id);
  const again = kind === 'resubmit';
  const { error, setError, busy, save } = useFormSave();
  const [on, setOn] = useState<string | null>(today);

  if (!claim) return <Screen><Body>This claim is no longer in your binder.</Body></Screen>;

  const submit = async () => {
    const ok = await save(async () => {
      if (!on) throw new RangeError('Choose the date');
      await changeClaim(claim.id, (stored) => (again ? resubmitClaim(stored, on, today) : submitClaim(stored, on, today)));
    });
    if (ok) AccessibilityInfo.announceForAccessibility(claimSubmittedMessage(again));
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel={again ? 'Save the resubmission date' : 'Save the submitted date'} onPress={() => void submit()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <DateField label={again ? 'Resubmitted on' : 'Submitted on'} value={on} onChange={setOn} maximumDate={new Date()} />
      <Body muted>This only records the date. IEPBinder never sends a claim.</Body>
    </Screen>
  );
}
