import { useState } from 'react';
import { createEntry, editEntry } from '../src/data/repository';
import { fieldsChanged, INCIDENT_CATEGORIES, INCIDENT_LABELS, MAX_FOLLOW_UP, MAX_TEXT, parseIncidentForm, startOfMinute, type IncidentCategory } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateTimeField, Field, MultiPick } from '../src/ui/fields';
import { useDiscardGuard } from '../src/ui/useDiscardGuard';
import { useEditing } from '../src/ui/useEditing';
import { useFormSave } from '../src/ui/useFormSave';

/** The values the form opened with. Any difference later means unsaved changes. */
type IncidentFields = {
  when: Date; category: IncidentCategory; text: string; followUp: string; kids: string[];
};

export default function IncidentForm() {
  const { records } = useApp();
  const { existing, missing } = useEditing('incident');
  const { error, setError, busy, save } = useFormSave();
  const [initial] = useState((): IncidentFields => ({
    when: existing ? new Date(existing.occurredAt) : startOfMinute(new Date()),
    category: existing?.category ?? 'schedule',
    text: existing?.text ?? '',
    followUp: existing?.followUp ?? '',
    kids: existing ? [...existing.children] : [],
  }));
  const [when, setWhen] = useState(initial.when);
  const [category, setCategory] = useState<IncidentCategory>(initial.category);
  const [text, setText] = useState(initial.text);
  const [followUp, setFollowUp] = useState(initial.followUp);
  const [kids, setKids] = useState<string[]>([...initial.kids]);
  const allowLeave = useDiscardGuard(!missing && fieldsChanged(initial, { when, category, text, followUp, kids }));
  if (missing) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const submit = () => void save(() => {
    const input = parseIncidentForm({ occurredAt: when, category, text, followUp, children: kids });
    return existing ? editEntry(existing.id, input) : createEntry(input);
  }, !existing, allowLeave);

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
