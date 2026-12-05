import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteLine, saveLine } from '../src/data/repository';
import { newId, parseLineFields, type LineFields } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, IconButton, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { initialLineFields, LineInputs, SEP } from '../src/ui/LineInputs';

/** Add or edit an estimate line. Only a line still awaiting a decision can be opened: a decided line is locked until reopened. */
export default function LineForm() {
  const { inspectionId, itemId, lineId } = useLocalSearchParams<{ inspectionId: string; itemId?: string; lineId?: string }>();
  const { inspections, lines, settings, refresh } = useRecords();
  const inspection = inspections.find((i) => i.id === inspectionId);
  const existing = lineId ? lines.find((l) => l.id === lineId) : undefined;
  const position = lines.filter((l) => l.inspectionId === inspectionId).reduce((max, l) => Math.max(max, l.position + 1), 0);
  const [form, setForm] = useState<LineFields>(() => initialLineFields(
    { id: existing?.id ?? newId('ln'), inspectionId, itemId: existing ? existing.itemId : itemId ?? null, position: existing?.position ?? position }, existing, settings,
  ));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<LineFields>) => setForm((prev) => ({ ...prev, ...patch }));

  const attempt = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try { await task(); await refresh(); router.back(); } catch (e: unknown) { setError(e instanceof Error ? e.message : 'This could not be saved.'); } finally { setBusy(false); }
  };
  const save = () => attempt(async () => {
    const parsed = parseLineFields(form, SEP);
    await saveLine(existing ? { ...parsed, decision: existing.decision, record: existing.record } : parsed);
    hapticSuccess();
  });
  const remove = () => Alert.alert('Delete this line?', 'It will be removed from the estimate. This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => void attempt(() => deleteLine(form.id)) },
  ]);

  return (
    <Screen footer={<Button icon="save" label="Save line" disabled={busy} onPress={() => void save()} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <LineInputs f={form} set={set} currency={inspection?.currency ?? settings.currency} />
      {existing ? <IconButton icon="delete" tone="danger" label="Delete line" onPress={remove} /> : null}
    </Screen>
  );
}
