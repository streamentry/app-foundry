import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteQualification, saveQualification } from '../src/data/repository';
import {
  assertProcessFree, dateKey, daysBetween, makeQualification, newId, PROCESS_LABELS, PROCESSES, type Process, type Qualification,
} from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirmDestructive } from '../src/ui/confirmations';
import { Choice, DateField, Field } from '../src/ui/inputs';
import { hapticSuccess } from '../src/ui/haptics';

function Closed() {
  return (
    <Screen>
      <Body>This welder is no longer in your records.</Body>
      <Button kind="quiet" label="Close" onPress={() => router.back()} />
    </Screen>
  );
}

function removeProcess(q: Qualification, welderName: string, refresh: () => Promise<void>, onError: (m: string) => void): void {
  confirmDestructive({
    title: 'Remove this process?', text: `${PROCESS_LABELS[q.process]} will no longer be tracked for ${welderName}. Logged tickets are kept.`, button: 'Remove',
    action: async () => { await deleteQualification(q.id); await refresh(); router.back(); }, onError,
  });
}

interface QualValues { process: Process | null; positions: string; qualifiedOn: string | null; note: string }

/** Validates the form and writes the qualification. Throws a RangeError with a plain message. */
async function submitQualification(id: string, welderId: string, v: QualValues, others: readonly Qualification[], today: string): Promise<void> {
  if (!v.process) throw new RangeError('Every process is already qualified for this welder.');
  if (!v.qualifiedOn) throw new RangeError('Choose the date this qualification starts from.');
  if (daysBetween(today, v.qualifiedOn) > 0) throw new RangeError('The qualified-on date cannot be in the future.');
  const q = makeQualification({ id, welderId, process: v.process, positions: v.positions, qualifiedOn: v.qualifiedOn, note: v.note });
  assertProcessFree(others, q);
  await saveQualification(q);
}

export default function QualificationForm() {
  const { welderId, id, first } = useLocalSearchParams<{ welderId: string; id?: string; first?: string }>();
  const { data, refresh } = useRecords();
  const welder = data.welders.find((w) => w.id === welderId);
  const existing = id ? data.qualifications.find((q) => q.id === id) : undefined;
  const today = dateKey(new Date());
  const taken = data.qualifications.filter((q) => q.welderId === welderId && q.id !== existing?.id).map((q) => q.process);

  const [process, setProcess] = useState<Process | null>(existing?.process ?? PROCESSES.find((p) => !taken.includes(p)) ?? null);
  const [positions, setPositions] = useState(existing?.positions ?? '');
  const [qualifiedOn, setQualifiedOn] = useState<string | null>(existing?.qualifiedOn ?? today);
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!welder) return <Closed />;

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      await submitQualification(existing?.id ?? newId('ql'), welder.id, { process, positions, qualifiedOn, note }, data.qualifications, today);
      hapticSuccess();
      await refresh();
      if (first === '1') router.replace({ pathname: '/welder/[id]', params: { id: welder.id } });
      else router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This qualification could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add process'} onPress={save} disabled={saving || !process} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${welder.name} · ${welder.stamp}`}</Body>
      <Choice label="Process" options={PROCESSES} labels={PROCESS_LABELS} value={process} onChange={setProcess} disabled={taken}
        help="Processes already qualified for this welder are dimmed." />
      <Field label="Positions" value={positions} onChangeText={setPositions} placeholder="e.g. 1G 2G 3G" maxLength={60} autoCapitalize="characters"
        help="Free text. BeadMark does not interpret it." />
      <DateField label="Qualified on" value={qualifiedOn} onChange={setQualifiedOn} maximumDate={new Date()}
        help="Continuity counts from this date until the first ticket for this process is logged." />
      <Field label="Note" value={note} onChangeText={setNote} placeholder="Optional, e.g. qualification record number" multiline maxLength={500} />
      {existing ? <Button kind="danger" label="Remove this process" onPress={() => removeProcess(existing, welder.name, refresh, setError)} /> : null}
    </Screen>
  );
}
