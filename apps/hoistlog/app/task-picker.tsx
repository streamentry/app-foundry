import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveTasks } from '../src/data/repository';
import { dateKey, daysBetween, makeTask, newId } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { localizeError, t } from '../src/i18n';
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
        <Body>{t.common.unitGone}</Body>
        <Button kind="quiet" label={t.common.close} icon="close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const has = new Set(tasks.filter((task) => task.unitId === unit.id).map((task) => task.name.toLowerCase()));
  const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const save = async () => {
    setError(null);
    if (picked.length === 0) { setError(t.tasks.chooseOneTask); return; }
    if (lastDone && daysBetween(today, lastDone) > 0) { setError(t.tasks.lastDoneFuture); return; }
    try {
      setSaving(true);
      const chosen = templates.filter((tpl) => picked.includes(tpl.id));
      await saveTasks(chosen.map((tpl) => makeTask({ id: newId('task'), unitId: unit.id, name: tpl.name, intervalMonths: tpl.intervalMonths, lastDone })));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? localizeError(e.message, t) : t.tasks.pickerSaveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label={t.tasks.addTasksLabel(picked.length)} icon="add" onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{t.tasks.pickerIntro(unit.designation)}</Body>
      {templates.length === 0 ? (
        <Banner text={t.tasks.templatesEmpty} />
      ) : templates.map((tpl) => {
        const onUnit = has.has(tpl.name.toLowerCase());
        return (
          <CheckRow
            key={tpl.id}
            label={tpl.name}
            detail={t.intervalText(tpl.intervalMonths)}
            checked={picked.includes(tpl.id)}
            onToggle={() => toggle(tpl.id)}
            disabled={onUnit}
            checkedWord={null}
            uncheckedWord={onUnit ? t.tasks.onUnitWord : null}
            accessibilityNote={onUnit ? t.tasks.alreadyOnUnit : undefined}
          />
        );
      })}
      <DateField label={t.tasks.fieldLastDoneAll} value={lastDone} onChange={setLastDone} optional maximumDate={new Date()}
        help={t.tasks.lastDoneAllHelp} />
    </Screen>
  );
}
