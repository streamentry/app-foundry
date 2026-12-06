import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deletePerson, savePerson } from '../src/data/repository';
import { newId } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A person whose results are kept apart. A first name or initials is enough. */
export default function PersonForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, setActivePerson } = useApp();
  const existing = id ? records.persons.find((p) => p.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');
  const lastOne = records.persons.length <= 1;

  const submit = () => void save(async () => {
    if (!existing && !name.trim()) throw new RangeError('Name is required');
    const person = { id: existing?.id ?? newId('p'), name };
    await savePerson(person);
    if (!existing) await setActivePerson(person.id);
  });

  const remove = async () => {
    if (!existing) return;
    const message = `${existing.name || 'Me'} and every test, result and medication saved for them will be removed from this device.`;
    if (!(await confirm('Delete this person?', message, 'Continue'))) return;
    if (!(await confirm('Delete everything for them?', 'This is the last step and it cannot be undone.', 'Delete'))) return;
    await save(async () => { await deletePerson(existing.id); }, { then: () => router.dismissTo('/') });
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the person" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="First name" icon="person" value={name} onChangeText={setName} maxLength={30} autoFocus={!existing} placeholder={existing ? 'Me' : 'Name'} help="A first name or initials is enough. No dates of birth or record numbers." />
      {existing && !lastOne ? <Button kind="danger" icon="delete" label="Delete person" accessibilityLabel="Delete this person and their records" onPress={() => void remove()} /> : null}
    </Screen>
  );
}
