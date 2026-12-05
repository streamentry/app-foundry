import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteLabel, saveLabel } from '../src/data/repository';
import { cleanCode, newId } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Choice, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

const KIND_LABELS = { timed: 'Timed', untimed: 'Untimed' } as const;

/** Adds or edits a service label: the user's own code text and whether its minutes count. */
export default function LabelForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { home, refresh } = useApp();
  const existing = id ? home.labels.find((l) => l.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [code, setCode] = useState(existing?.code ?? '');
  const [kind, setKind] = useState<'timed' | 'untimed'>(existing && !existing.timed ? 'untimed' : 'timed');

  const submit = () => void save(async () => {
    await saveLabel({ id: existing?.id ?? newId('l'), code: cleanCode(code), timed: kind === 'timed' });
  });
  const remove = async () => {
    if (!existing) return;
    if (!(await confirm('Delete this service?', 'Past sessions keep the code they were timed with.', 'Delete'))) return;
    try {
      await deleteLabel(existing.id);
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The service could not be deleted.');
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the service" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Service code" icon="tag" value={code} onChangeText={setCode} maxLength={24} autoCorrect={false} autoFocus={!existing} help="Your own code or name. Nothing is pre-filled." />
      <Choice label="Counts by" options={['timed', 'untimed'] as const} value={kind} onChange={setKind} labels={KIND_LABELS} />
      <Body muted>Timed minutes go through the 8-minute rule. An untimed service counts one unit per session.</Body>
      {existing ? <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this service" onPress={() => void remove()} /> : null}
    </Screen>
  );
}
