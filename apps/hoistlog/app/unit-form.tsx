import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteUnit, saveUnit } from '../src/data/repository';
import { makeUnit, newId, UNIT_TYPE_LABELS, UNIT_TYPES, type UnitType } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function UnitForm() {
  const { buildingId, id } = useLocalSearchParams<{ buildingId?: string; id?: string }>();
  const { buildings, units, tasks, visits, findings, refresh } = useRecords();
  const existing = id ? units.find((u) => u.id === id) : undefined;
  const building = buildings.find((b) => b.id === (existing?.buildingId ?? buildingId));
  const [designation, setDesignation] = useState(existing?.designation ?? '');
  const [type, setType] = useState<UnitType>(existing?.type ?? 'traction');
  const [registry, setRegistry] = useState(existing?.registry ?? '');
  const [capacity, setCapacity] = useState(existing?.capacity ?? '');
  const [floors, setFloors] = useState(existing?.floors ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!building) {
    return (
      <Screen>
        <Body>This building is no longer in your records.</Body>
        <Button kind="quiet" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      const unit = makeUnit({ id: existing?.id ?? newId('unit'), buildingId: building.id, designation, type, registry, capacity, floors });
      await saveUnit(unit);
      hapticSuccess();
      await refresh();
      if (existing) router.back();
      else router.replace({ pathname: '/unit/[id]', params: { id: unit.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This unit could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const t = tasks.filter((x) => x.unitId === existing.id).length;
    const v = visits.filter((x) => x.unitId === existing.id).length;
    const f = findings.filter((x) => x.unitId === existing.id).length;
    Alert.alert(
      `Delete ${existing.designation}?`,
      `This also removes its ${t} ${t === 1 ? 'task' : 'tasks'}, ${v} ${v === 1 ? 'visit' : 'visits'} and ${f} ${f === 1 ? 'finding' : 'findings'}. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete unit', style: 'destructive', onPress: async () => {
            try {
              await deleteUnit(existing.id);
              await refresh();
              router.dismissAll();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This unit could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Save unit'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{building.name}</Body>
      <Field label="Unit designation" value={designation} onChangeText={setDesignation} placeholder="Car 1, Freight A, Escalator N" maxLength={60} autoFocus={!existing} />
      <Choice label="Type" options={UNIT_TYPES} labels={UNIT_TYPE_LABELS} value={type} onChange={setType} />
      <Field label="State or registry number" value={registry} onChangeText={setRegistry} placeholder="As shown on the unit, optional" maxLength={60} autoCapitalize="characters" />
      <Field label="Capacity" value={capacity} onChangeText={setCapacity} placeholder="For example 2500 lb, optional" maxLength={60} />
      <Field label="Floors served" value={floors} onChangeText={setFloors} placeholder="For example L to 6, optional" maxLength={60} />
      {existing ? <Button kind="danger" label="Delete this unit" onPress={remove} /> : null}
    </Screen>
  );
}
