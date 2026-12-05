import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { addSystem, deleteSystem, saveItemText } from '../src/data/repository';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, IconButton, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';

/** Add a system to the rail, or rename one and keep a note on it. The headings are the owner's, not a standard. */
export default function ItemForm() {
  const { inspectionId, itemId } = useLocalSearchParams<{ inspectionId: string; itemId?: string }>();
  const { items, lines, refresh } = useRecords();
  const existing = itemId ? items.find((i) => i.id === itemId) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const attempt = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try { await task(); await refresh(); router.back(); } catch (e: unknown) { setError(e instanceof Error ? e.message : 'This could not be saved.'); } finally { setBusy(false); }
  };
  const save = () => attempt(async () => {
    if (existing) await saveItemText(existing.id, name, note);
    else await addSystem(inspectionId, name);
    hapticSuccess();
  });
  const count = existing ? lines.filter((l) => l.itemId === existing.id).length : 0;
  const remove = () => {
    if (!existing) return;
    Alert.alert(
      `Remove ${existing.name}?`,
      count > 0 ? `Its ${count} estimate ${count === 1 ? 'line' : 'lines'} will be erased too. This cannot be undone.` : 'This system will be removed from this inspection.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => void attempt(() => deleteSystem(existing.id)) }],
    );
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save this system" disabled={busy} onPress={() => void save()} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="System" icon="wrench" value={name} onChangeText={setName} placeholder="e.g. Wipers" maxLength={60} autoFocus={!existing} />
      {existing ? <Field label="Note" icon="note" value={note} onChangeText={setNote} placeholder="What you saw" multiline maxLength={1000} /> : null}
      {existing ? <IconButton icon="delete" tone="danger" label={`Remove ${existing.name}`} onPress={remove} /> : null}
    </Screen>
  );
}
