import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteEquipment, saveEquipment } from '../src/data/repository';
import { EMPTY_TARGETS_TEXT, parseTargetsText, targetsToText, type TargetKey, type TargetsText } from '../src/domain/input';
import {
  EQUIPMENT_KINDS, KIND_LABELS, METERING_DEVICES, METERING_LABELS, makeEquipment, newId, type EquipmentKind, type MeteringDevice,
} from '../src/domain/model';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { Choice, DoneAccessory, Field } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';
import { TargetFields } from '../src/ui/TargetFields';

interface Details { site: string; name: string; make: string; model: string; serial: string; refrigerant: string; filterSize: string; locationNote: string }

export default function EquipmentForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { equipment, visits, unit, refresh } = useRecords();
  const existing = id ? equipment.find((e) => e.id === id) : undefined;

  const [d, setD] = useState<Details>({
    site: existing?.site ?? '', name: existing?.name ?? '', make: existing?.make ?? '', model: existing?.model ?? '',
    serial: existing?.serial ?? '', refrigerant: existing?.refrigerant ?? '', filterSize: existing?.filterSize ?? '',
    locationNote: existing?.locationNote ?? '',
  });
  const [kind, setKind] = useState<EquipmentKind>(existing?.kind ?? 'splitAC');
  const [metering, setMetering] = useState<MeteringDevice>(existing?.metering ?? 'txv');
  const [targets, setTargets] = useState<TargetsText>(existing ? targetsToText(existing.targets, unit) : EMPTY_TARGETS_TEXT);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const parsedTargets = parseTargetsText(targets, unit);
  const set = (key: keyof Details) => (value: string) => setD((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    setError(null);
    if (!parsedTargets.valid) { setError('Fix the highlighted target fields first.'); return; }
    try {
      setSaving(true);
      await saveEquipment(makeEquipment({ id: existing?.id ?? newId('eq'), ...d, kind, metering, targets: parsedTargets.targets }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This unit could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const count = visits.filter((v) => v.equipmentId === existing.id).length;
    Alert.alert(
      `Delete ${existing.name}?`,
      `This also deletes its ${count} visit${count === 1 ? '' : 's'}. This cannot be undone. Export or back up first if you may need them.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteEquipment(existing.id);
              await refresh();
              router.dismissTo('/');
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This unit could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add unit'} onPress={save} disabled={saving} />}>
      <DoneAccessory />
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Unit label" value={d.name} onChangeText={set('name')} placeholder="e.g. Upstairs AC" maxLength={80} autoFocus={!existing} />
      <Field label="Customer or site" value={d.site} onChangeText={set('site')} placeholder="Groups units on the home screen" maxLength={80} />
      <Choice label="Kind" options={EQUIPMENT_KINDS} value={kind} onChange={setKind} labels={KIND_LABELS} />
      <Field label="Make" value={d.make} onChangeText={set('make')} maxLength={80} />
      <Field label="Model" value={d.model} onChangeText={set('model')} maxLength={80} autoCapitalize="characters" autoCorrect={false} />
      <Field label="Serial" value={d.serial} onChangeText={set('serial')} maxLength={80} autoCapitalize="characters" autoCorrect={false} />
      <Field label="Refrigerant label" value={d.refrigerant} onChangeText={set('refrigerant')} placeholder="As printed on the data plate"
        help="Free text. CoilNote does not look up refrigerant data." maxLength={80} />
      <Choice label="Metering device" options={METERING_DEVICES} value={metering} onChange={setMetering} labels={METERING_LABELS} />
      <Field label="Filter size" value={d.filterSize} onChangeText={set('filterSize')} placeholder="e.g. 16x25x1" maxLength={80} autoCorrect={false} />
      <Field label="Location note" value={d.locationNote} onChangeText={set('locationNote')} placeholder="Attic, roof, key box…" multiline maxLength={500} />

      <TargetFields text={targets} errors={parsedTargets.errors} unit={unit} onChange={(key: TargetKey, value) => setTargets((prev) => ({ ...prev, [key]: value }))} />

      {existing ? (
        <>
          <SectionLabel>Remove</SectionLabel>
          <Body muted>Deleting a unit also deletes every visit recorded against it.</Body>
          <Button kind="danger" label="Delete unit and its visits" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
