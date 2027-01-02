import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteTask, saveTasks } from '../src/data/repository';
import { dateKey, daysBetween, makeTask, newId, parseInterval } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { localizeError, t } from '../src/i18n';
import { Banner, Body, Button, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function TaskForm() {
  const { unitId, id } = useLocalSearchParams<{ unitId?: string; id?: string }>();
  const { units, tasks, refresh } = useRecords();
  const existing = id ? tasks.find((task) => task.id === id) : undefined;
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
        <Body>{t.common.unitGone}</Body>
        <Button kind="quiet" label={t.common.close} icon="close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const save = async () => {
    setError(null);
    if (lastDone && daysBetween(today, lastDone) > 0) { setError(t.tasks.lastDoneFuture); return; }
    try {
      const months = parseInterval(interval);
      if (months === null) { setError(t.tasks.intervalPrompt); return; }
      setSaving(true);
      await saveTasks([makeTask({ id: existing?.id ?? newId('task'), unitId: unit.id, name, intervalMonths: months, lastDone })]);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? localizeError(e.message, t) : t.tasks.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(
      t.tasks.deleteTitle(existing.name),
      t.tasks.deleteBody,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.tasks.deleteAction, style: 'destructive', onPress: async () => {
            try {
              await deleteTask(existing.id);
              await refresh();
              router.back();
            } catch (e: unknown) {
              setError(e instanceof Error ? localizeError(e.message, t) : t.tasks.deleteFailed);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? t.common.saveChanges : t.tasks.saveTask} icon="save" onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{unit.designation}</Body>
      <Field label={t.tasks.fieldName} value={name} onChangeText={setName} placeholder={t.tasks.taskNameExample} maxLength={80} autoFocus={!existing} />
      <Field
        label={t.tasks.fieldInterval}
        value={interval}
        onChangeText={setInterval}
        keyboardType="number-pad"
        placeholder={t.tasks.intervalPlaceholder}
        help={t.tasks.taskIntervalHelp}
        maxLength={3}
      />
      <DateField label={t.tasks.fieldLastDone} value={lastDone} onChange={setLastDone} optional maximumDate={new Date()}
        help={t.tasks.lastDoneHelp} />
      {existing ? <Button kind="danger" label={t.tasks.deleteThis} icon="delete" onPress={remove} /> : null}
    </Screen>
  );
}
