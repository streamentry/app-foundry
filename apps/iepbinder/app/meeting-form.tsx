import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveMeeting } from '../src/data/repository';
import { MEETING_LABELS, MEETING_TYPES, newId, parseMeetingForm, type MeetingType } from '../src/domain/index.ts';
import { review } from '../src/review';
import { useApp } from '../src/state/AppState';
import { attendeeList, AttendeeEditor, attendeeState, NO_ATTENDEES } from '../src/ui/AttendeeEditor';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Choice, DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Adds a meeting, or edits its date, type, attendees and notes. Action items are added on the meeting page. */
export default function MeetingForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, activeChild, today } = useApp();
  const existing = id ? records.meetings.find((m) => m.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [date, setDate] = useState<string | null>(existing?.date ?? today);
  const [type, setType] = useState<MeetingType>(existing?.type ?? 'iep');
  const [people, setPeople] = useState(existing ? attendeeState(existing.attendees) : NO_ATTENDEES);
  const [notes, setNotes] = useState(existing?.notes ?? '');

  if ((id && !existing) || !activeChild) return <Screen><Body>This meeting is no longer in your binder.</Body></Screen>;

  const submit = () => {
    const meetingId = existing?.id ?? newId('m');
    void save(
      async () => {
        const meeting = parseMeetingForm({ date, type, attendees: attendeeList(people), notes }, meetingId, existing?.childId ?? activeChild.id, existing?.actions ?? []);
        await saveMeeting(meeting);
      },
      {
        after: existing ? undefined : () => {
          review.completed();
          router.push(`/meeting/${meetingId}`);
        },
      },
    );
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the meeting" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <DateField label="Date" value={date} onChange={setDate} />
      <Choice label="Type" options={MEETING_TYPES} value={type} onChange={setType} labels={MEETING_LABELS} />
      <AttendeeEditor value={people} onChange={setPeople} />
      <Field label="Notes" icon="note" value={notes} onChangeText={setNotes} multiline maxLength={4000} placeholder="What was said and decided" help="Your own notes. Avoid student IDs and diagnosis codes." />
    </Screen>
  );
}
