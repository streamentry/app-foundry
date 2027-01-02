import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveVisit } from '../src/data/repository';
import {
  completedFrom, dateKey, daysBetween, dueTaskIds, makeFinding, makeVisit, newId, taskState,
} from '../src/domain';
import { review } from '../src/review';
import { useRecords } from '../src/state/AppState';
import { localizeError, t } from '../src/i18n';
import { Banner, Body, Button, DateField, Field, Screen, SectionLabel } from '../src/ui/components';
import { CheckRow, RadioRow, ToggleRow } from '../src/ui/controls';
import { FindingDrafts, type FindingDraft } from '../src/ui/FindingDraft';
import { hapticSelection, hapticSuccess } from '../src/ui/haptics';

export default function VisitForm() {
  const params = useLocalSearchParams<{ buildingId?: string; unitId?: string }>();
  const { route, units, tasks, today, refresh } = useRecords();
  const [buildingId, setBuildingId] = useState<string | null>(params.buildingId ?? null);
  const [unitId, setUnitId] = useState<string | null>(params.unitId ?? null);
  const [date, setDate] = useState<string | null>(dateKey(new Date()));
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [callback, setCallback] = useState(false);
  const [notes, setNotes] = useState('');
  const [drafts, setDrafts] = useState<readonly FindingDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const buildingChoices = route.filter((s) => s.units.length > 0);
  const unitChoices = units.filter((u) => u.buildingId === buildingId).sort((a, b) => a.designation.localeCompare(b.designation, undefined, { numeric: true }));
  const unitTasks = tasks.filter((task) => task.unitId === unitId).sort((a, b) => a.name.localeCompare(b.name));

  const chooseBuilding = (id: string) => { setBuildingId(id); setUnitId(null); setPicked([]); };
  const chooseUnit = (id: string) => { setUnitId(id); setPicked([]); };
  const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const due = dueTaskIds(unitTasks, today);
  const pickDue = () => {
    setPicked((cur) => [...cur, ...due.filter((id) => !cur.includes(id))]);
    hapticSelection();
  };

  const save = async () => {
    setError(null);
    if (!buildingId || !unitId) { setError(t.visit.chooseBuildingAndUnit); return; }
    if (!date) { setError(t.visit.chooseVisitDate); return; }
    if (daysBetween(today, date) > 0) { setError(t.visit.future); return; }
    if (!callback && picked.length === 0 && drafts.length === 0 && !notes.trim()) {
      setError(t.visit.nothingRecorded);
      return;
    }
    try {
      setSaving(true);
      const visit = makeVisit({ id: newId('vis'), buildingId, unitId, date, callback, notes, completed: completedFrom(unitTasks, picked) });
      const findings = drafts.map((d) => makeFinding({
        id: newId('fnd'), buildingId, unitId, visitId: visit.id, description: d.description, priority: d.priority,
        redTagged: d.redTagged, openedOn: date, closedOn: null, resolution: '',
      }));
      await saveVisit(visit, findings);
      review.completed();
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? localizeError(e.message, t) : t.visit.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label={t.visit.save} icon="save" onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}

      {params.buildingId ? null : (
        <>
          <SectionLabel>{t.visit.sectionBuilding}</SectionLabel>
          {buildingChoices.length === 0 ? <Body muted>{t.visit.addUnitFirst}</Body> : buildingChoices.map((s) => (
            <RadioRow key={s.building.id} label={s.building.name} detail={s.building.address || undefined}
              selected={buildingId === s.building.id} onSelect={() => chooseBuilding(s.building.id)} />
          ))}
        </>
      )}

      {buildingId && !params.unitId ? (
        <>
          <SectionLabel>{t.visit.sectionUnit}</SectionLabel>
          {unitChoices.map((u) => (
            <RadioRow key={u.id} label={u.designation} detail={t.unitTypes[u.type]} selected={unitId === u.id} onSelect={() => chooseUnit(u.id)} />
          ))}
        </>
      ) : null}

      {unitId ? (
        <>
          <DateField label={t.visit.fieldVisitDate} value={date} onChange={setDate} maximumDate={new Date()} />
          <SectionLabel>{t.visit.sectionTasksCompleted}</SectionLabel>
          {due.length > 0 && due.some((id) => !picked.includes(id)) ? (
            <Button kind="quiet" icon="checklist" label={t.visit.pickDueTasks} hint={t.visit.pickDueHint(due.length)} onPress={pickDue} />
          ) : null}
          {unitTasks.length === 0 ? <Body muted>{t.visit.noTasks}</Body> : unitTasks.map((task) => {
            const state = taskState(task, today);
            return (
              <CheckRow key={task.id} label={task.name} detail={t.visit.taskDetail(t.status[state.status], t.describeDue(state))}
                checked={picked.includes(task.id)} onToggle={() => toggle(task.id)} />
            );
          })}
          <ToggleRow label={t.visit.callback} value={callback} onChange={setCallback} />
          <Field label={t.visit.fieldWorkNotes} value={notes} onChangeText={setNotes} placeholder={t.visit.workNotesPlaceholder} multiline maxLength={1000} />
          <FindingDrafts drafts={drafts} onChange={setDrafts} />
        </>
      ) : null}
    </Screen>
  );
}
