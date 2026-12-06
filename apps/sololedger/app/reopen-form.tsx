import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { reopenQuarterRecord } from '../src/data/repository';
import { quarterLabel } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Reopening a closed quarter needs a reason. The close and the reopen both stay on record. */
export default function ReopenForm() {
  const { start } = useLocalSearchParams<{ start: string }>();
  const { records, today } = useApp();
  const { error, setError, busy, save } = useFormSave();
  const [reason, setReason] = useState('');
  if (!start) return <Screen><Body>This quarter is no longer available.</Body></Screen>;
  const label = quarterLabel(start, records.settings.fiscalStartMonth);

  const submit = async () => {
    if (!reason.trim()) { setError('Enter a reason'); return; }
    if (!(await confirm(`Reopen ${label}?`, 'Its lines become editable again. The close and this reopen stay in the quarter history.', 'Reopen'))) return;
    await save(async () => { await reopenQuarterRecord(start, reason, today); });
  };

  return (
    <Screen footer={<Button icon="undo" label="Reopen" accessibilityLabel={`Reopen ${label}`} onPress={() => void submit()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`Say why ${label} is being reopened.`}</Body>
      <Field label="Reason" icon="note" value={reason} onChangeText={setReason} multiline maxLength={200} autoFocus />
    </Screen>
  );
}
