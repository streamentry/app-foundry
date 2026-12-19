import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deletePerson, savePerson } from '../src/data/repository';
import { newId } from '../src/domain/index.ts';
import { t } from '../src/i18n';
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
    if (!existing && !name.trim()) throw new RangeError(t.nameRequired);
    const person = { id: existing?.id ?? newId('p'), name };
    await savePerson(person);
    if (!existing) await setActivePerson(person.id);
  });

  const remove = async () => {
    if (!existing) return;
    const message = t.deletePersonMessage(existing.name || t.me);
    if (!(await confirm(t.deletePersonTitle, message, t.continueLabel))) return;
    if (!(await confirm(t.deleteEverythingForThemTitle, t.lastStepIrreversible, t.deleteAction))) return;
    await save(async () => { await deletePerson(existing.id); }, { then: () => router.dismissTo('/') });
  };

  return (
    <Screen footer={<Button icon="save" label={t.save} accessibilityLabel={t.savePersonSpoken} onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label={t.firstName} icon="person" value={name} onChangeText={setName} maxLength={30} autoFocus={!existing} placeholder={existing ? t.me : t.namePlaceholder} help={t.firstNameHelp} />
      {existing && !lastOne ? <Button kind="danger" icon="delete" label={t.deletePerson} accessibilityLabel={t.deletePersonSpoken} onPress={() => void remove()} /> : null}
    </Screen>
  );
}
