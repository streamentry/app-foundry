import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteJob, saveJob } from '../src/data/repository';
import { dateKey, newId } from '../src/domain/dates';
import { CATEGORY_STARTERS, CLASS_STARTERS, makeJob, makeRoom } from '../src/domain/model';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Missing, Screen, Suggestions } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { useAction } from '../src/ui/useAction';

const unique = (values: readonly string[]): readonly string[] => [...new Set(values.filter(Boolean))];

export default function JobForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { jobs, refresh } = useRecords();
  const existing = id ? jobs.find((j) => j.id === id) : undefined;
  const today = dateKey(new Date());
  const { error, setError, busy, run } = useAction();

  const [name, setName] = useState(existing?.name ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [lossDate, setLossDate] = useState<string | null>(existing?.lossDate ?? today);
  const [category, setCategory] = useState(existing?.categoryLabel ?? '');
  const [klass, setKlass] = useState(existing?.classLabel ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [firstRoom, setFirstRoom] = useState('');

  if (id && !existing) return <Missing what="job" onClose={() => router.back()} />;

  const categories = unique([...jobs.map((j) => j.categoryLabel), ...CATEGORY_STARTERS]).slice(0, 8);
  const classes = unique([...jobs.map((j) => j.classLabel), ...CLASS_STARTERS]).slice(0, 8);

  const save = async () => {
    if (!lossDate) { setError('Choose the loss date.'); return; }
    const jobId = existing?.id ?? newId('job');
    const ok = await run(async () => {
      const job = makeJob({
        id: jobId, name, address, lossDate, categoryLabel: category, classLabel: klass, notes,
        closedOn: existing?.closedOn ?? null, closedEarly: existing?.closedEarly ?? false,
      });
      const room = !existing && firstRoom.trim()
        ? makeRoom({ id: newId('room'), jobId, name: firstRoom, position: 0 })
        : undefined;
      await saveJob(job, room);
      hapticSuccess();
      await refresh();
    });
    if (!ok) return;
    if (existing) router.back();
    else router.replace({ pathname: '/job/[id]', params: { id: jobId } });
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(
      'Delete this job?',
      `“${existing.name}” with all its rooms, points, readings and equipment will be removed from this device. Export the drying log first if you need it. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete job', style: 'destructive', onPress: () => void run(async () => {
            await deleteJob(existing.id);
            await refresh();
            router.dismissAll();
          }, 'This job could not be deleted.'),
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Start job'} onPress={() => void save()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Job name" value={name} onChangeText={setName} placeholder="Customer or reference" maxLength={80} autoFocus={!existing} />
      <Field label="Address" value={address} onChangeText={setAddress} placeholder="Loss address" maxLength={160} />
      <DateField label="Loss date" value={lossDate} onChange={setLossDate} maximumDate={new Date()} />
      <Field label="Category label" value={category} onChangeText={setCategory} placeholder="Optional" maxLength={40}
        help="Your own wording. DryTrace does not check it against any standard." />
      <Suggestions label="Category" options={categories} onPick={setCategory} />
      <Field label="Class label" value={klass} onChangeText={setKlass} placeholder="Optional" maxLength={40}
        help="Your own wording. These chips are editable starting points, not a rule." />
      <Suggestions label="Class" options={classes} onPick={setKlass} />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Source of loss, access notes…" multiline maxLength={500} />
      {existing ? null : (
        <Field label="First room (optional)" value={firstRoom} onChangeText={setFirstRoom} placeholder="e.g. Kitchen" maxLength={80}
          help="You can add rooms and moisture points after the job is created." />
      )}
      {existing ? <Button kind="danger" label="Delete this job" onPress={remove} disabled={busy} /> : <Body muted>Readings stay on this device.</Body>}
    </Screen>
  );
}
