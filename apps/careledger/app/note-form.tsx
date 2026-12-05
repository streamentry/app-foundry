import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveNote } from '../src/data/repository';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A dated note on the bill's history. Paid, closed and void bills take notes too: that is how a correction is made. */
export default function NoteForm() {
  const { billId } = useLocalSearchParams<{ billId: string }>();
  const { records, today } = useApp();
  const bill = records.bills.find((b) => b.id === billId);
  const { error, setError, busy, save } = useFormSave();
  const [text, setText] = useState('');

  if (!bill) return <Screen><Body>This bill is no longer in your records.</Body></Screen>;

  return (
    <Screen footer={<Button icon="save" label="Save note" accessibilityLabel="Save the note to the history" onPress={() => void save(() => saveNote(bill.id, text, today))} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Note" icon="note" value={text} onChangeText={setText} multiline maxLength={500} autoFocus help="Call dates and reference numbers. Keep it short." />
    </Screen>
  );
}
