import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveVisit } from '../src/data/repository';
import {
  completedFrom, dateKey, daysBetween, describeDue, makeFinding, makeVisit, newId, STATUS_WORD, taskState, UNIT_TYPE_LABELS,
} from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Screen, SectionLabel } from '../src/ui/components';
import { CheckRow, RadioRow, ToggleRow } from '../src/ui/controls';
import { FindingDrafts, type FindingDraft } from '../src/ui/FindingDraft';
import { hapticSuccess } from '../src/ui/haptics';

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
  const unitTasks = tasks.filter((t) => t.unitId === unitId).sort((a, b) => a.name.localeCompare(b.name));

  const chooseBuilding = (id: string) => { setBuildingId(id); setUnitId(null); setPicked([]); };
  const chooseUnit = (id: string) => { setUnitId(id); setPicked([]); };
  const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const save = async () => {
    setError(null);
    if (!buildingId || !unitId) { setError('Choose the building and the unit.'); return; }
    if (!date) { setError('Choose the visit date.'); return; }
    if (daysBetween(today, date) > 0) { setError('Log visits once they have happened. The date cannot be in the future.'); return; }
    if (!callback && picked.length === 0 && drafts.length === 0 && !notes.trim()) {
      setError('Mark at least one task done, add a finding or a note, or switch on call-back.');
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
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This visit could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label="Save visit" onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}

      {params.buildingId ? null : (
        <>
          <SectionLabel>Building</SectionLabel>
          {buildingChoices.length === 0 ? <Body muted>Add a unit to a building first.</Body> : buildingChoices.map((s) => (
            <RadioRow key={s.building.id} label={s.building.name} detail={s.building.address || undefined}
              selected={buildingId === s.building.id} onSelect={() => chooseBuilding(s.building.id)} />
          ))}
        </>
      )}

      {buildingId && !params.unitId ? (
        <>
          <SectionLabel>Unit</SectionLabel>
          {unitChoices.map((u) => (
            <RadioRow key={u.id} label={u.designation} detail={UNIT_TYPE_LABELS[u.type]} selected={unitId === u.id} onSelect={() => chooseUnit(u.id)} />
          ))}
        </>
      ) : null}

      {unitId ? (
        <>
          <DateField label="Visit date" value={date} onChange={setDate} maximumDate={new Date()} />
          <SectionLabel>Tasks completed</SectionLabel>
          {unitTasks.length === 0 ? <Body muted>This unit has no tasks yet. You can still log a call-back, a note or findings.</Body> : unitTasks.map((t) => {
            const state = taskState(t, today);
            return (
              <CheckRow key={t.id} label={t.name} detail={`${STATUS_WORD[state.status]} · ${describeDue(state)}`}
                checked={picked.includes(t.id)} onToggle={() => toggle(t.id)} />
            );
          })}
          <ToggleRow label="Call-back (unscheduled call)" value={callback} onChange={setCallback} />
          <Field label="Work notes" value={notes} onChangeText={setNotes} placeholder="What you did, parts, who you spoke to" multiline maxLength={1000} />
          <FindingDrafts drafts={drafts} onChange={setDrafts} />
        </>
      ) : null}
    </Screen>
  );
}
