import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useRecords } from '../src/state/AppState';
import { confirmDestructive, errorText } from '../src/ui/confirm';
import { Button, Field } from '../src/ui/controls';
import { Banner, Body, Screen } from '../src/ui/layout';

/** Voiding keeps the visit in history with its reason and leaves it out of counts. */
export default function VoidForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { actions } = useRecords();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    if (!(await confirmDestructive('Void this visit?', 'It stays in history marked Void and is left out of counts. This cannot be undone.', 'Void visit'))) return;
    try {
      await actions.voidVisit(id, reason);
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'The visit could not be voided.'));
    }
  };
  return (
    <Screen footer={<Button kind="danger" label="Void visit" icon="void" accessibilityLabel="Void this visit" onPress={() => void save()} disabled={reason.trim() === ''} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>Use this for a visit logged by mistake.</Body>
      <Field label="Reason" value={reason} onChangeText={setReason} multiline maxLength={200} autoFocus placeholder="e.g. Started at the wrong site" />
    </Screen>
  );
}
