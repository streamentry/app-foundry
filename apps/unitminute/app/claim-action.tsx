import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { moveClaim } from '../src/data/repository';
import { appealClaim, denyClaim, writeOffClaim, type Claim } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

type Action = 'deny' | 'appeal' | 'writeOff';

const COPY: Readonly<Record<Action, { title: string; button: string; label: string }>> = {
  deny: { title: 'Record the denial', button: 'Mark denied', label: 'Mark this claim denied' },
  appeal: { title: 'Record the appeal', button: 'Mark appealed', label: 'Mark this claim appealed' },
  writeOff: { title: 'Write off the balance', button: 'Write off', label: 'Write off this claim' },
};

function isAction(value: string | undefined): value is Action {
  return value === 'deny' || value === 'appeal' || value === 'writeOff';
}

/** One sheet for the moves that need text or a date: denial, appeal and write-off. */
export default function ClaimAction() {
  const { id, action } = useLocalSearchParams<{ id: string; action: string }>();
  const { home } = useApp();
  const claim = home.claims.find((c) => c.id === id);
  const { error, setError, busy, save } = useFormSave();
  const [reason, setReason] = useState('');
  const [appealBy, setAppealBy] = useState<string | null>(claim?.appealBy ?? null);

  if (!claim || !isAction(action)) return <Screen><Body>This claim is no longer available.</Body></Screen>;

  const move = (stored: Claim): Claim => {
    if (action === 'deny') return denyClaim(stored, { reason, appealBy });
    if (action === 'appeal') return appealClaim(stored, { appealBy });
    return writeOffClaim(stored, reason);
  };
  const submit = () => void save(async () => { await moveClaim(claim.id, move); });
  const copy = COPY[action];

  return (
    <Screen footer={<Button kind={action === 'writeOff' ? 'danger' : 'primary'} icon={action === 'writeOff' ? 'void' : 'save'} label={copy.button} accessibilityLabel={copy.label} onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{copy.title}</Body>
      {action === 'deny' ? <Field label="Denial reason" icon="note" value={reason} onChangeText={setReason} multiline maxLength={200} help="In your own words." /> : null}
      {action === 'writeOff' ? <Field label="Reason" icon="note" value={reason} onChangeText={setReason} multiline maxLength={200} autoFocus /> : null}
      {action !== 'writeOff' ? <DateField label="Appeal by (you set this)" value={appealBy} onChange={setAppealBy} /> : null}
    </Screen>
  );
}
