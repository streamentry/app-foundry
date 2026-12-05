import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { voidEntryRecord } from '../src/data/repository';
import { formatEntryRef } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Voiding needs a reason. The line stays on the tape, struck through, and leaves the totals. */
export default function VoidForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, today } = useApp();
  const { error, setError, busy, save } = useFormSave();
  const [reason, setReason] = useState('');
  const entry = records.entries.find((e) => e.id === id);

  if (!entry) return <Screen><Body>This entry is no longer available.</Body></Screen>;
  const ref = formatEntryRef(entry.number);

  const submit = async () => {
    if (!reason.trim()) { setError('Enter a reason'); return; }
    if (!(await confirm(`Void ${ref}?`, `${ref} stays on the tape, struck through, and is left out of the totals. This cannot be undone.`, 'Void'))) return;
    await save(async () => { await voidEntryRecord(entry.id, { on: today, reason }); });
  };

  return (
    <Screen footer={<Button kind="danger" icon="void" label="Void" accessibilityLabel={`Void ${ref}`} onPress={() => void submit()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${ref} stays visible as void. Say why.`}</Body>
      <Field label="Reason" icon="note" value={reason} onChangeText={setReason} multiline maxLength={200} autoFocus />
    </Screen>
  );
}
