import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { newId, nextPosition, STARTER_AREAS } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { confirmDestructive, errorText } from '../src/ui/confirm';
import { Button, Choice, Field } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';
import { Banner, Screen } from '../src/ui/layout';

type Starter = (typeof STARTER_AREAS)[number];
const STARTER_LABELS: Readonly<Record<string, string>> = Object.fromEntries(STARTER_AREAS.map((n) => [n, n]));

/** One modal for both kinds: an area (name) or a task (name, plus a new area when the site has none). */
export default function ChecklistForm() {
  const { kind, siteId, id, areaId } = useLocalSearchParams<{ kind: 'area' | 'task'; siteId: string; id?: string; areaId?: string }>();
  const { areas, tasks, actions } = useRecords();
  const area = kind === 'area' && id ? areas.find((a) => a.id === id) : undefined;
  const task = kind === 'task' && id ? tasks.find((t) => t.id === id) : undefined;
  const siteAreas = areas.filter((a) => a.siteId === siteId);
  const [name, setName] = useState(area?.name ?? task?.name ?? '');
  const [areaName, setAreaName] = useState('Other');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const editing = Boolean(area ?? task);
  const needsArea = kind === 'task' && !editing && !areaId && siteAreas.length === 0;

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      if (kind === 'area') {
        await actions.saveArea({ id: area?.id ?? newId('a'), siteId, name, position: area?.position ?? nextPosition(siteAreas) });
      } else {
        let target = task?.areaId ?? areaId;
        if (!target) {
          target = newId('a');
          await actions.saveArea({ id: target, siteId, name: areaName, position: nextPosition(siteAreas) });
        }
        const inArea = tasks.filter((t) => t.areaId === target);
        await actions.saveTask({ id: task?.id ?? newId('t'), siteId, areaId: target, name, position: task?.position ?? nextPosition(inArea) });
      }
      hapticSuccess();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const what = area ? `the area ${area.name} and its tasks` : `the task ${task?.name ?? ''}`;
    if (!(await confirmDestructive('Delete from checklist?', `This removes ${what}. Past visits keep their own record. This cannot be undone.`, 'Delete'))) return;
    try {
      if (area) await actions.deleteArea(area.id);
      else if (task) await actions.deleteTask(task.id);
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This could not be deleted.'));
    }
  };

  const noun = kind === 'area' ? 'area' : 'task';
  return (
    <Screen footer={<Button label={editing ? 'Save' : `Add ${noun}`} icon="save" accessibilityLabel={editing ? `Save ${noun}` : `Add ${noun}`} onPress={() => void save()} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {kind === 'area' && !editing ? (
        <Choice<Starter> label="Starter names" options={STARTER_AREAS} value={STARTER_AREAS.includes(name) ? name : null} onChange={setName} labels={STARTER_LABELS} />
      ) : null}
      {needsArea ? (
        <Choice<Starter> label="Area" options={STARTER_AREAS} value={STARTER_AREAS.includes(areaName) ? areaName : null} onChange={setAreaName} labels={STARTER_LABELS} />
      ) : null}
      <Field label={kind === 'area' ? 'Area name' : 'Task'} value={name} onChangeText={setName} placeholder={kind === 'area' ? 'e.g. Reception' : 'e.g. Vacuum entry mat'} maxLength={kind === 'area' ? 80 : 120} autoFocus={!editing} />
      {editing ? <Button kind="danger" label="Delete" icon="delete" accessibilityLabel={`Delete this ${noun}`} onPress={() => void remove()} /> : null}
    </Screen>
  );
}
