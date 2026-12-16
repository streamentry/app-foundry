import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { canAddAsset } from '@foundry/pro-access';
import { deleteSystem, saveSystem } from '../src/data/repository';
import { makeSystem, MAX_INTERVAL_MONTHS, newId, SYSTEM_KINDS, SYSTEM_LABELS, type SystemKind } from '../src/domain/property';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function SystemForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { systems, entries, refresh } = useRecords();
  const pro = usePro();
  const existing = id ? systems.find((s) => s.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<SystemKind>(existing?.kind ?? 'septic');
  const [interval, setInterval] = useState(existing?.intervalMonths ? String(existing.intervalMonths) : '');
  const [due, setDue] = useState<string | null>(existing?.dueOverride ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [initial] = useState(() => ({ name, kind, interval, due, notes }));

  const dirty = name !== initial.name || kind !== initial.kind || interval !== initial.interval
    || due !== initial.due || notes !== initial.notes;
  // Set right before a successful save or delete leaves the screen, so the guard lets it through.
  const doneRef = useRef(false);
  usePreventRemove(dirty && !saving, ({ repeat }) => {
    if (doneRef.current) {
      repeat();
      return;
    }
    Alert.alert('Discard changes?', 'Your edits on this screen have not been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => repeat() },
    ]);
  });

  const save = async () => {
    setError(null);
    const months = interval.trim() ? Number(interval.trim()) : null;
    if (months !== null && (!Number.isInteger(months) || months < 1 || months > MAX_INTERVAL_MONTHS)) {
      setError(`Repeat interval must be a whole number from 1 to ${MAX_INTERVAL_MONTHS}.`);
      return;
    }
    if (!existing && !canAddAsset(PRO_PLAN, systems.length, pro.isPro).allowed) {
      doneRef.current = true;
      router.replace({ pathname: '/pro', params: { reason: 'systems' } });
      return;
    }
    try {
      setSaving(true);
      const system = makeSystem({ id: existing?.id ?? newId('sys'), name, kind, intervalMonths: months, dueOverride: due, notes });
      await saveSystem(system);
      hapticSuccess();
      await refresh();
      doneRef.current = true;
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This system could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const count = entries.filter((e) => e.systemId === existing.id).length;
    Alert.alert(
      `Delete ${existing.name}?`,
      count ? `This also deletes ${count} logged service${count === 1 ? '' : 's'}. This cannot be undone.` : 'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteSystem(existing.id);
              await refresh();
              doneRef.current = true;
              router.dismissTo('/');
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This system could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button icon="save" label={existing ? 'Save' : 'Add system'} accessibilityLabel={existing ? 'Save changes' : undefined} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Name or location" value={name} onChangeText={setName} placeholder="e.g. Back field septic tank" maxLength={60} autoFocus={!existing} returnKeyType="done" />
      <Choice label="System type" options={SYSTEM_KINDS} labels={SYSTEM_LABELS} value={kind} onChange={setKind} />
      <Field
        label="Repeat every (months)"
        value={interval}
        onChangeText={(t) => setInterval(t.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        placeholder="Optional"
        help="Use your contractor's or manual's schedule. Acrefolio suggests none."
        maxLength={3}
      />
      <DateField label="Next due date (optional)" value={due} onChange={setDue} optional />
      <Body muted>A set date applies until you log a service on or after it.</Body>
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Tank size, lid location, permit number…" multiline maxLength={500} />
      {existing ? <Button kind="danger" icon="delete" label="Delete system" accessibilityLabel="Delete system and its history" onPress={remove} /> : null}
    </Screen>
  );
}
