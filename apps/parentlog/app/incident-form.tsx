import { useState } from 'react';
import { createEntry, editEntry } from '../src/data/repository';
import { INCIDENT_CATEGORIES, INCIDENT_LABELS, MAX_FOLLOW_UP, MAX_TEXT, parseIncidentForm, startOfMinute, type IncidentCategory } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateTimeField, Field, MultiPick } from '../src/ui/fields';
import { useEditing } from '../src/ui/useEditing';
import { useFormSave } from '../src/ui/useFormSave';

export default function IncidentForm() {
  const { records } = useApp();
  const { existing, missing } = useEditing('incident');
  const { error, setError, busy, save } = useFormSave();
  const [when, setWhen] = useState(existing ? new Date(existing.occurredAt) : startOfMinute(new Date()));
  const [category, setCategory] = useState<IncidentCategory>(existing?.category ?? 'schedule');
  const [text, setText] = useState(existing?.text ?? '');
  const [followUp, setFollowUp] = useState(existing?.followUp ?? '');
  const [kids, setKids] = useState<string[]>(existing ? [...existing.children] : []);
  if (missing) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const submit = () => void save(() => {
    const input = parseIncidentForm({ occurredAt: when, category, text, followUp, children: kids });
    return existing ? editEntry(existing.id, input) : createEntry(input);
  }, !existing);

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the incident" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <DateTimeField label="When" value={when} onChange={setWhen} />
      <Choice label="Category" options={INCIDENT_CATEGORIES} value={category} labels={INCIDENT_LABELS} onChange={setCategory} />
      <Field
        label="What happened" icon="note" value={text} onChangeText={setText} multiline maxLength={MAX_TEXT} placeholder="Facts: who, what, when"
        help={`${text.length} of ${MAX_TEXT}. Facts: who, what, when.`}
      />
      <MultiPick label="Children involved" options={records.settings.children} value={kids} onChange={setKids} />
      <Field label="Follow-up" icon="todo" value={followUp} onChangeText={setFollowUp} maxLength={MAX_FOLLOW_UP} placeholder="Optional" />
    </Screen>
  );
}
