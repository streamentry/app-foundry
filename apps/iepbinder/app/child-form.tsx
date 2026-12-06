import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteChild, saveChild } from '../src/data/repository';
import { MAX_NAME, newId, parseChildForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { plural } from '../src/ui/format';
import { useFormSave } from '../src/ui/useFormSave';

/** Adds or renames a child. Each child has their own binder. Deleting one removes everything in it. */
export default function ChildForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, refresh, setActiveChild } = useApp();
  const existing = id ? records.children.find((c) => c.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');
  const removing = useRef(false);

  if (id && !existing) return <Screen><Body>This child is no longer in your binder.</Body></Screen>;

  const submit = () => {
    const childId = existing?.id ?? newId('ch');
    void save(async () => {
      await saveChild(parseChildForm(name, childId));
      if (!existing) await setActiveChild(childId);
    });
  };

  const remove = async () => {
    if (!existing || removing.current) return;
    removing.current = true;
    try {
      await confirmAndDelete(existing.id, existing.name);
    } finally {
      removing.current = false;
    }
  };

  const confirmAndDelete = async (childId: string, childName: string) => {
    const meetings = records.meetings.filter((m) => m.childId === childId).length;
    const incidents = records.incidents.filter((i) => i.childId === childId).length;
    const claims = records.claims.filter((c) => c.childId === childId).length;
    const ok = await confirm(
      `Delete ${childName}'s binder?`,
      `This removes ${plural(meetings, 'meeting', 'meetings')}, ${plural(incidents, 'incident', 'incidents')} and ${plural(claims, 'claim', 'claims')}. Files you exported are not affected. This cannot be undone.`,
      'Delete binder',
    );
    if (!ok) return;
    try {
      await deleteChild(childId);
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'That child could not be deleted.');
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the child" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="First name or initials" icon="person" value={name} onChangeText={setName} maxLength={MAX_NAME} autoCapitalize="words" autoFocus={!existing} help="Add no student ID or diagnosis." />
      {existing && records.children.length > 1 ? (
        <Button kind="danger" icon="delete" label="Delete" accessibilityLabel={`Delete ${existing.name}'s binder and everything in it`} onPress={() => void remove()} disabled={busy} />
      ) : null}
    </Screen>
  );
}
