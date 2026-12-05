import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteEntry, saveEntry } from '../src/data/repository';
import { dateKey, formatMoney, makeEntry, newId, parseMoney, WORK_KINDS, WORK_LABELS, type WorkKind } from '../src/domain/property';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function ServiceForm() {
  const { systemId, id } = useLocalSearchParams<{ systemId: string; id?: string }>();
  const { systems, entries, refresh } = useRecords();
  const system = systems.find((s) => s.id === systemId);
  const existing = id ? entries.find((e) => e.id === id) : undefined;

  const [date, setDate] = useState<string | null>(existing?.date ?? dateKey(new Date()));
  const [work, setWork] = useState<WorkKind>(existing?.work ?? (system?.kind === 'septic' ? 'pumped' : 'serviced'));
  const [contractor, setContractor] = useState(existing?.contractor ?? '');
  const [cost, setCost] = useState(existing ? formatMoney(existing.costMinor) : '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!system) {
    return (
      <Screen>
        <Body>This system is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const save = async () => {
    setError(null);
    if (!date) { setError('Choose the date the work was done.'); return; }
    try {
      setSaving(true);
      const entry = makeEntry({
        id: existing?.id ?? newId('svc'), systemId: system.id, date, work, contractor, costMinor: parseMoney(cost), note,
      });
      await saveEntry(entry);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This service could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete this service?', `${WORK_LABELS[existing.work]} on ${existing.date} will be removed. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteEntry(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This service could not be deleted.');
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button icon="save" label={existing ? 'Save' : 'Log service'} accessibilityLabel={existing ? 'Save changes' : undefined} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{system.name}</Body>
      <DateField label="Date of work" value={date} onChange={setDate} />
      <Choice label="What was done" options={WORK_KINDS} labels={WORK_LABELS} value={work} onChange={setWork} />
      <Field label="Contractor" value={contractor} onChangeText={setContractor} placeholder="Optional" maxLength={60} />
      <Field label="Cost" value={cost} onChangeText={setCost} placeholder="Optional, e.g. 425.00" keyboardType="decimal-pad" help="Your own currency, exact to the cent." maxLength={14} />
      <Field label="Note" value={note} onChangeText={setNote} placeholder="Invoice number, findings, parts replaced…" multiline maxLength={500} />
      {existing ? <Button kind="danger" icon="delete" label="Delete service" accessibilityLabel="Delete this service" onPress={remove} /> : null}
    </Screen>
  );
}
