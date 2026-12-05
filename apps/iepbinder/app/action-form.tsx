import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { addAction, changeAction } from '../src/data/repository';
import { defaultDueDate, newId, OWNER_ROLES, parseActionForm, reviseAction, ROLE_LABELS, type OwnerRole } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Adds a promise from a meeting: what, who owns it and when it is due. Save and add keeps the sheet open for the next one. */
export default function ActionForm() {
  const { meetingId, id } = useLocalSearchParams<{ meetingId?: string; id?: string }>();
  const { records, today } = useApp();
  const meeting = records.meetings.find((m) => m.id === meetingId);
  const existing = meeting?.actions.find((a) => a.id === id);
  const { error, setError, busy, save } = useFormSave();
  const [text, setText] = useState(existing?.text ?? '');
  const [owner, setOwner] = useState<OwnerRole>(existing?.ownerRole ?? 'parent');
  const [due, setDue] = useState<string | null>(existing?.dueOn ?? defaultDueDate(today));
  const [saved, setSaved] = useState(0);

  if (!meeting || (id && !existing)) return <Screen><Body>This meeting is no longer in your binder.</Body></Screen>;

  const submit = (another: boolean) => void save(async () => {
    if (existing) {
      if (!due) throw new RangeError('Choose a due date');
      await changeAction(existing.id, (stored) => reviseAction(stored, { text, ownerRole: owner, dueOn: due }));
      return;
    }
    await addAction(parseActionForm({ text, owner, due }, newId('a'), meeting.id));
  }, { stay: another }).then((ok) => {
    if (ok && another) {
      setText('');
      setSaved((n) => n + 1);
    }
  });

  return (
    <Screen
      footer={(
        <>
          <Button icon="save" label="Save" accessibilityLabel="Save the action item" onPress={() => submit(false)} disabled={busy} />
          {existing ? null : <Button kind="quiet" icon="add" label="Save and add" accessibilityLabel="Save this action item and add another" onPress={() => submit(true)} disabled={busy} />}
        </>
      )}
    >
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {saved > 0 ? <Banner text={`Saved ${saved}. Add the next one.`} /> : null}
      <Field label="What was promised" icon="todo" value={text} onChangeText={setText} maxLength={280} multiline autoFocus={!existing} placeholder="Send the latest report" />
      <Choice label="Owner" options={OWNER_ROLES} value={owner} onChange={setOwner} labels={ROLE_LABELS} />
      <DateField label="Due" value={due} onChange={setDue} />
    </Screen>
  );
}
