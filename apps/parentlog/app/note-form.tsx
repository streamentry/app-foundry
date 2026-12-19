import { useState } from 'react';
import { createEntry, editEntry } from '../src/data/repository';
import { fieldsChanged, MAX_TEXT, parseNoteForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field, MultiPick } from '../src/ui/fields';
import { useDiscardGuard } from '../src/ui/useDiscardGuard';
import { useEditing } from '../src/ui/useEditing';
import { useFormSave } from '../src/ui/useFormSave';

/** The values the form opened with. Any difference later means unsaved changes. */
type NoteFields = { text: string; kids: string[] };

export default function NoteForm() {
  const { records } = useApp();
  const { existing, missing } = useEditing('note');
  const { error, setError, busy, save } = useFormSave();
  const [initial] = useState((): NoteFields => ({ text: existing?.text ?? '', kids: existing ? [...existing.children] : [] }));
  const [text, setText] = useState(initial.text);
  const [kids, setKids] = useState<string[]>([...initial.kids]);
  const allowLeave = useDiscardGuard(!missing && fieldsChanged(initial, { text, kids }));
  if (missing) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const submit = () => void save(() => {
    const input = parseNoteForm({ occurredAt: existing ? new Date(existing.occurredAt) : new Date(), text, children: kids });
    return existing ? editEntry(existing.id, input) : createEntry(input);
  }, !existing, allowLeave);

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the note" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Note" icon="note" value={text} onChangeText={setText} multiline maxLength={MAX_TEXT} help={`${text.length} of ${MAX_TEXT}. The time is saved with it.`} />
      <MultiPick label="Children" options={records.settings.children} value={kids} onChange={setKids} />
    </Screen>
  );
}
