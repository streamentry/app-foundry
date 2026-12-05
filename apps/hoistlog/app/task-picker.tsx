import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveTasks } from '../src/data/repository';
import { dateKey, daysBetween, intervalText, makeTask, newId } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Screen } from '../src/ui/components';
import { CheckRow } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';

export default function TaskPicker() {
  const { unitId } = useLocalSearchParams<{ unitId: string }>();
  const { units, templates, tasks, refresh } = useRecords();
  const unit = units.find((u) => u.id === unitId);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [lastDone, setLastDone] = useState<string | null>(null);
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

  const has = new Set(tasks.filter((t) => t.unitId === unit.id).map((t) => t.name.toLowerCase()));
  const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const save = async () => {
    setError(null);
    if (picked.length === 0) { setError('Choose at least one task.'); return; }
    if (lastDone && daysBetween(today, lastDone) > 0) { setError('The last-done date cannot be in the future.'); return; }
    try {
      setSaving(true);
      const chosen = templates.filter((t) => picked.includes(t.id));
      await saveTasks(chosen.map((t) => makeTask({ id: newId('task'), unitId: unit.id, name: t.name, intervalMonths: t.intervalMonths, lastDone })));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'These tasks could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label={picked.length ? `Add ${picked.length} ${picked.length === 1 ? 'task' : 'tasks'}` : 'Add tasks'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${unit.designation}. Intervals come from your templates and can be edited on each task afterwards.`}</Body>
      {templates.length === 0 ? (
        <Banner text="Your template list is empty. Add templates in Settings, or add a custom task to this unit." />
      ) : templates.map((t) => {
        const onUnit = has.has(t.name.toLowerCase());
        return (
          <CheckRow
            key={t.id}
            label={t.name}
            detail={intervalText(t.intervalMonths)}
            checked={picked.includes(t.id)}
            onToggle={() => toggle(t.id)}
            disabled={onUnit}
            checkedWord={null}
            uncheckedWord={onUnit ? 'ON UNIT' : null}
            accessibilityNote={onUnit ? 'Already on this unit' : undefined}
          />
        );
      })}
      <DateField label="Last done (optional, applied to all)" value={lastDone} onChange={setLastDone} optional maximumDate={new Date()}
        help="Leave blank if unknown. Tasks with no date show as NO DATE until a visit completes them." />
    </Screen>
  );
}
