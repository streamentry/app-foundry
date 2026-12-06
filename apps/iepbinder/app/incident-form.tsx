import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { createIncident, editIncident } from '../src/data/repository';
import {
  LEARNED_LABELS, LEARNED_VIA, newId, parseIncidentForm, ROLE_LABELS, ROLES, timeKey, type LearnedVia, type Role,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateField, Field, TimeField, Toggle } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

const ROLE_ONLY = Object.fromEntries(ROLES.map((r) => [r, ROLE_LABELS[r]])) as Readonly<Record<Role, string>>;

/** Logs what happened, where, who reported it and how you found out. Follow-up is a switch. */
export default function IncidentForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, activeChild, today } = useApp();
  const existing = id ? records.incidents.find((i) => i.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [date, setDate] = useState<string | null>(existing?.date ?? today);
  const [time, setTime] = useState(existing?.time ?? timeKey(new Date()));
  const [what, setWhat] = useState(existing?.what ?? '');
  const [place, setPlace] = useState(existing?.place ?? '');
  const [by, setBy] = useState<Role>(existing?.reportedBy ?? 'teacher');
  const [via, setVia] = useState<LearnedVia>(existing?.learnedVia ?? 'call');
  const [follow, setFollow] = useState(existing?.followUpNeeded ?? false);
  const [note, setNote] = useState(existing?.followUpNote ?? '');

  if ((id && !existing) || !activeChild) return <Screen><Body>This incident is no longer in your binder.</Body></Screen>;

  const submit = () => void save(async () => {
    const built = parseIncidentForm(
      { date, time, what, place, reportedBy: by, learnedVia: via, followUpNeeded: follow, followUpNote: note },
      existing?.id ?? newId('i'), existing?.childId ?? activeChild.id, today,
    );
    if (existing) await editIncident(built, today);
    else await createIncident(built);
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the incident" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="What happened" icon="warning" value={what} onChangeText={setWhat} multiline maxLength={280} autoFocus={!existing} placeholder="Short and factual" help="Keep it short. Leave out names of other children." />
      <DateField label="Date" value={date} onChange={setDate} maximumDate={new Date()} />
      <TimeField label="Time" value={time} onChange={setTime} />
      <Field label="Where" icon="location" value={place} onChangeText={setPlace} maxLength={120} placeholder="Playground" />
      <Choice label="Reported by" options={ROLES} value={by} onChange={setBy} labels={ROLE_ONLY} />
      <Choice label="How you found out" options={LEARNED_VIA} value={via} onChange={setVia} labels={LEARNED_LABELS} />
      <Toggle label="Follow-up needed" value={follow} onChange={setFollow} />
      {follow ? <Field label="Follow-up note" icon="note" value={note} onChangeText={setNote} multiline maxLength={4000} placeholder="Ask the nurse for the report" /> : null}
    </Screen>
  );
}
