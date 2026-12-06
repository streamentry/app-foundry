import { useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { deleteRecipient, saveRecipient } from '../src/data/repository';
import { newId, parseRecipientForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A person the paperwork is for. A first name or initials only: no member numbers, no birth dates. */
export default function RecipientForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records } = useApp();
  const existing = id ? records.recipients.find((r) => r.id === id) : undefined;
  const newPersonId = useRef(newId('r')).current;
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');

  const removing = useRef(false);
  const remove = async () => {
    if (!existing || removing.current) return;
    removing.current = true;
    try {
      if (!(await confirm(`Remove ${existing.name}?`, 'The name is removed from the list. This cannot be undone.', 'Remove'))) return;
      await save(() => deleteRecipient(existing.id));
    } finally {
      removing.current = false;
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Save name" accessibilityLabel="Save the name" onPress={() => void save(() => saveRecipient(parseRecipientForm(existing?.id ?? newPersonId, name)))} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="First name" icon="person" value={name} onChangeText={setName} maxLength={40} autoCapitalize="words" autoFocus help="A first name or initials only. Never a member ID or a number." />
      {existing ? <Button kind="danger" icon="delete" label="Remove" accessibilityLabel={`Remove ${existing.name}`} onPress={() => void remove()} disabled={busy} /> : null}
    </Screen>
  );
}
