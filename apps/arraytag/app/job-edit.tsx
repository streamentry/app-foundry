import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { addJob, change, dropJob, freshId, refuse } from '../src/keep/change.ts';
import { useJob } from '../src/keep/roofs.ts';
import { dayOf } from '../src/model/days.ts';
import { editJob, newJob } from '../src/model/job.ts';
import { MOST } from '../src/model/types.ts';
import { sure } from '../src/ui/ask.ts';
import { Button, Field } from '../src/ui/controls.tsx';
import { DayField } from '../src/ui/DayField.tsx';
import { useAskOnLeave } from '../src/ui/useLeave.ts';
import { Page } from '../src/ui/Page.tsx';
import { useCount } from '../src/ui/useCount.ts';

export default function JobEdit() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const job = useJob(id);
  const tally = useCount();
  const [name, setName] = useState(job?.name ?? '');
  const [ref, setRef] = useState(job?.ref ?? '');
  const [note, setNote] = useState(job?.note ?? '');
  const [first] = useState(() => job?.day ?? dayOf(new Date()));
  const [day, setDay] = useState(first);
  const leave = useAskOnLeave(
    name !== (job?.name ?? '') ||
      ref !== (job?.ref ?? '') ||
      note !== (job?.note ?? '') ||
      day !== first,
  );

  const save = (): void => {
    const words = { name: name.trim(), ref: ref.trim(), note: note.trim(), day };
    if (job !== undefined) {
      if (!change(job.id, (j, now) => editJob(j, words, now))) return;
      leave();
      router.back();
      return;
    }
    if (words.name === '') return void refuse('no-name');
    const made = newJob({ id: freshId(), ...words }, Date.now());
    if (!addJob(made)) return;
    tally('job_added');
    leave();
    router.replace({ pathname: '/face-edit', params: { id: made.id } });
  };
  const remove = (): void => {
    if (job === undefined) return;
    sure('Delete this job?', 'Its map, serials and swap history go with it.', 'Delete', () => {
      if (!dropJob(job.id)) return;
      leave();
      router.dismissTo('/');
    });
  };
  return (
    <Page>
      <Field
        label="Site or job name"
        value={name}
        onChangeText={setName}
        maxLength={MOST.name}
        autoFocus={job === undefined}
      />
      <Field label="Reference, optional" value={ref} onChangeText={setRef} maxLength={MOST.name} />
      <DayField label="Day of the installation" day={day} onChange={setDay} />
      <Field
        label="Note, optional"
        value={note}
        onChangeText={setNote}
        maxLength={MOST.note}
        multiline
      />
      <Button
        look="main"
        icon="check"
        label={job === undefined ? 'Draw roof' : 'Save'}
        onPress={save}
      />
      {job === undefined ? null : (
        <Button look="risk" icon="delete" label="Delete job" onPress={remove} />
      )}
    </Page>
  );
}
