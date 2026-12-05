import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteTask, saveTasks } from '../src/data/repository';
import { dateKey, daysBetween, makeTask, newId, parseInterval } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function TaskForm() {
  const { unitId, id } = useLocalSearchParams<{ unitId?: string; id?: string }>();
  const { units, tasks, refresh } = useRecords();
  const existing = id ? tasks.find((t) => t.id === id) : undefined;
  const unit = units.find((u) => u.id === (existing?.unitId ?? unitId));
  const [name, setName] = useState(existing?.name ?? '');
  const [interval, setInterval] = useState(existing ? String(existing.intervalMonths) : '');
  const [lastDone, setLastDone] = useState<string | null>(existing?.lastDone ?? null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const today = dateKey(new Date());

  if (!unit) {
    return (
      <Screen>
        <Body>This unit is no longer in your records.</Body>
        <Button kind="quiet" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const save = async () => {
    setError(null);
    if (lastDone && daysBetween(today, lastDone) > 0) { setError('The last-done date cannot be in the future.'); return; }
    try {
      const months = parseInterval(interval);
      if (months === null) { setError('Enter the interval in months, like 1, 12 or 60.'); return; }
      setSaving(true);
      await saveTasks([makeTask({ id: existing?.id ?? newId('task'), unitId: unit.id, name, intervalMonths: months, lastDone })]);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This task could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(
      `Delete “${existing.name}”?`,
      'The task is removed from this unit. Past visits keep its name. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete task', style: 'destructive', onPress: async () => {
            try {
              await deleteTask(existing.id);
              await refresh();
              router.back();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This task could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Save task'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{unit.designation}</Body>
      <Field label="Task name" value={name} onChangeText={setName} placeholder="For example Monthly maintenance visit" maxLength={80} autoFocus={!existing} />
      <Field
        label="Interval in months"
        value={interval}
        onChangeText={setInterval}
        keyboardType="number-pad"
        placeholder="1, 3, 12, 60"
        help="Set this from your own maintenance program and jurisdiction. Next due is last done plus this many months."
        maxLength={3}
      />
      <DateField label="Last done" value={lastDone} onChange={setLastDone} optional maximumDate={new Date()}
        help="Leave blank if unknown. A task with no date shows as NO DATE until a visit completes it." />
      {existing ? <Button kind="danger" label="Delete this task" onPress={remove} /> : null}
    </Screen>
  );
}
