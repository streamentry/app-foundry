import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveCategory } from '../src/data/repository';
import { newId, parseCategoryForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Adds or renames a category. Names are unique ignoring case. */
export default function CategoryForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records } = useApp();
  const existing = id ? records.categories.find((c) => c.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');

  if (id && !existing) return <Screen><Body>This category is no longer in your records.</Body></Screen>;

  const submit = () => void save(async () => {
    await saveCategory(parseCategoryForm(name, existing?.id ?? newId('cat'), records.categories));
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the category" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Name" icon="tag" value={name} onChangeText={setName} maxLength={30} placeholder="Packaging" autoFocus={!existing} />
    </Screen>
  );
}
