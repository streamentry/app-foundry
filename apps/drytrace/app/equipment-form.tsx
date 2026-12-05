import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteEquipment, saveEquipment } from '../src/data/repository';
import { dateKey, newId } from '../src/domain/dates';
import { equipmentFormula } from '../src/domain/drying';
import { EQUIPMENT_KINDS, EQUIPMENT_LABELS, makeEquipment, type EquipmentKind } from '../src/domain/model';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Missing, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { useAction } from '../src/ui/useAction';

const NO_ROOM = 'none';

export default function EquipmentForm() {
  const { jobId, id } = useLocalSearchParams<{ jobId: string; id?: string }>();
  const { jobs, rooms, equipment, refresh } = useRecords();
  const job = jobs.find((j) => j.id === jobId);
  const existing = id ? equipment.find((e) => e.id === id) : undefined;
  const today = dateKey(new Date());
  const [kind, setKind] = useState<EquipmentKind>(existing?.kind ?? 'dehumidifier');
  const [label, setLabel] = useState(existing?.label ?? '');
  const [room, setRoom] = useState(existing?.roomId ?? NO_ROOM);
  const [placedOn, setPlacedOn] = useState<string | null>(existing?.placedOn ?? today);
  const [removedOn, setRemovedOn] = useState<string | null>(existing?.removedOn ?? null);
  const { error, setError, busy, run } = useAction();

  if (!job || (id && !existing)) return <Missing what="job or equipment record" onClose={() => router.back()} />;
  const jobRooms = rooms.filter((r) => r.jobId === job.id).sort((a, b) => a.position - b.position);
  const roomLabels: Record<string, string> = { [NO_ROOM]: 'No room', ...Object.fromEntries(jobRooms.map((r) => [r.id, r.name])) };

  const draft = (): ReturnType<typeof makeEquipment> => makeEquipment({
    id: existing?.id ?? newId('eq'), jobId: job.id, roomId: room === NO_ROOM ? null : room, kind, label,
    placedOn: placedOn ?? '', removedOn,
  });

  const save = async () => {
    if (!placedOn) { setError('Choose the date the unit was placed.'); return; }
    const ok = await run(async () => {
      await saveEquipment(draft());
      hapticSuccess();
      await refresh();
    });
    if (ok) router.back();
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete this equipment record?', `${EQUIPMENT_LABELS[existing.kind]} ${existing.label} will be removed from the job and from equipment days. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete record', style: 'destructive', onPress: () => void run(async () => {
          await deleteEquipment(existing.id);
          await refresh();
          router.back();
        }, 'This record could not be deleted.'),
      },
    ]);
  };

  let preview = '';
  try { preview = placedOn ? equipmentFormula(draft(), today) : ''; } catch { preview = ''; }

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Place equipment'} onPress={() => void save()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Choice label="Type" options={EQUIPMENT_KINDS} labels={EQUIPMENT_LABELS} value={kind} onChange={setKind} />
      <Field label="Unit ID" value={label} onChangeText={setLabel} placeholder="Tag or serial, optional" maxLength={40} autoCapitalize="characters" />
      <Choice label="Room" options={[NO_ROOM, ...jobRooms.map((r) => r.id)]} labels={roomLabels} value={room} onChange={setRoom} />
      <DateField label="Placed" value={placedOn} onChange={setPlacedOn} maximumDate={new Date()} />
      <DateField label="Removed" value={removedOn} onChange={setRemovedOn} optional maximumDate={new Date()} help="Leave empty while the unit is still on site." />
      {preview ? <Body muted>{`Equipment days: ${preview}`}</Body> : null}
      {existing ? <Button kind="danger" label="Delete this record" onPress={remove} disabled={busy} /> : null}
    </Screen>
  );
}
