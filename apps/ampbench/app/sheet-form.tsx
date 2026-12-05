import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteSheet, saveSheet } from '../src/data/repository';
import { makeSheet, newId } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function SheetForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { sheets, calculations, refresh } = useRecords();
  const existing = id ? sheets.find((s) => s.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      await saveSheet(makeSheet({ id: existing?.id ?? newId('sheet'), name, note, createdAt: existing?.createdAt ?? new Date().toISOString() }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This sheet could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const count = calculations.filter((c) => c.sheetId === existing.id).length;
    Alert.alert(
      `Delete ${existing.name}?`,
      `This also deletes ${count} saved calculation${count === 1 ? '' : 's'} on the sheet. This cannot be undone. Share or back up first if you may need them.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteSheet(existing.id);
              await refresh();
              router.dismissTo('/');
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This sheet could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Create job sheet'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Job name" value={name} onChangeText={setName} maxLength={60} placeholder="e.g. Smith kitchen feeder" autoFocus={!existing} />
      <Field label="Note (optional)" value={note} onChangeText={setNote} maxLength={500} multiline placeholder="Panel, address, who asked…" />
      {existing ? (
        <>
          <Body muted>Deleting a sheet removes every calculation saved on it.</Body>
          <Button kind="danger" label="Delete sheet" hint="Also deletes its calculations" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
