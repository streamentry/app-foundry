import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteUnit, saveUnit } from '../src/data/repository';
import { makeUnit, newId, UNIT_TYPES, type UnitType } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { localizeError, t } from '../src/i18n';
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
        <Body>{t.common.buildingGone}</Body>
        <Button kind="quiet" label={t.common.close} icon="close" onPress={() => router.back()} />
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
      setError(e instanceof Error ? localizeError(e.message, t) : t.unit.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const taskCount = tasks.filter((x) => x.unitId === existing.id).length;
    const visitCount = visits.filter((x) => x.unitId === existing.id).length;
    const findingCount = findings.filter((x) => x.unitId === existing.id).length;
    Alert.alert(
      t.unit.deleteTitle(existing.designation),
      t.unit.deleteBody(taskCount, visitCount, findingCount),
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.unit.deleteAction, style: 'destructive', onPress: async () => {
            try {
              await deleteUnit(existing.id);
              await refresh();
              router.dismissAll();
            } catch (e: unknown) {
              setError(e instanceof Error ? localizeError(e.message, t) : t.unit.deleteFailed);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? t.common.saveChanges : t.unit.saveUnit} icon="save" onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{building.name}</Body>
      <Field label={t.unit.fieldDesignation} value={designation} onChangeText={setDesignation} placeholder={t.unit.designationPlaceholder} maxLength={60} autoFocus={!existing} />
      <Choice label={t.unit.fieldType} options={UNIT_TYPES} labels={t.unitTypes} value={type} onChange={setType} />
      <Field label={t.unit.fieldRegistry} value={registry} onChangeText={setRegistry} placeholder={t.unit.registryPlaceholder} maxLength={60} autoCapitalize="characters" />
      <Field label={t.unit.fieldCapacity} value={capacity} onChangeText={setCapacity} placeholder={t.unit.capacityPlaceholder} maxLength={60} />
      <Field label={t.unit.fieldFloors} value={floors} onChangeText={setFloors} placeholder={t.unit.floorsPlaceholder} maxLength={60} />
      {existing ? <Button kind="danger" label={t.unit.deleteThis} icon="delete" onPress={remove} /> : null}
    </Screen>
  );
}
