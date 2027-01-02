import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteBuilding, saveBuilding } from '../src/data/repository';
import { makeBuilding, newId } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { localizeError, t } from '../src/i18n';
import { Banner, Button, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function BuildingForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { buildings, units, visits, findings, refresh } = useRecords();
  const existing = id ? buildings.find((b) => b.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [access, setAccess] = useState(existing?.accessNotes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      const building = makeBuilding({ id: existing?.id ?? newId('bld'), name, address, accessNotes: access });
      await saveBuilding(building);
      hapticSuccess();
      await refresh();
      if (existing) router.back();
      else router.replace({ pathname: '/building/[id]', params: { id: building.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? localizeError(e.message, t) : t.building.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const own = units.filter((u) => u.buildingId === existing.id).length;
    const vis = visits.filter((v) => v.buildingId === existing.id).length;
    const fin = findings.filter((f) => f.buildingId === existing.id).length;
    Alert.alert(
      t.building.deleteTitle(existing.name),
      t.building.deleteBody(own, vis, fin),
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.building.deleteAction, style: 'destructive', onPress: async () => {
            try {
              await deleteBuilding(existing.id);
              await refresh();
              router.dismissAll();
            } catch (e: unknown) {
              setError(e instanceof Error ? localizeError(e.message, t) : t.building.deleteFailed);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? t.common.saveChanges : t.building.saveBuilding} icon="save" onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label={t.building.fieldName} value={name} onChangeText={setName} placeholder={t.building.namePlaceholder} maxLength={80} autoFocus={!existing} />
      <Field label={t.building.fieldAddress} value={address} onChangeText={setAddress} placeholder={t.building.addressPlaceholder} maxLength={500} multiline />
      <Field
        label={t.building.fieldAccessNotes}
        value={access}
        onChangeText={setAccess}
        placeholder={t.building.accessNotesPlaceholder}
        help={t.building.accessNotesHelp}
        maxLength={500}
        multiline
      />
      {existing ? <Button kind="danger" label={t.building.deleteThis} icon="delete" onPress={remove} /> : null}
    </Screen>
  );
}
