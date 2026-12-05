import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteBuilding, saveBuilding } from '../src/data/repository';
import { makeBuilding, newId } from '../src/domain';
import { useRecords } from '../src/state/AppState';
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
      setError(e instanceof Error ? e.message : 'This building could not be saved.');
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
      `Delete ${existing.name}?`,
      `This also removes its ${own} ${own === 1 ? 'unit' : 'units'}, their tasks, ${vis} ${vis === 1 ? 'visit' : 'visits'} and ${fin} ${fin === 1 ? 'finding' : 'findings'}. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete building', style: 'destructive', onPress: async () => {
            try {
              await deleteBuilding(existing.id);
              await refresh();
              router.dismissAll();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This building could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Save building'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Building name" value={name} onChangeText={setName} placeholder="Name or site code" maxLength={80} autoFocus={!existing} />
      <Field label="Address" value={address} onChangeText={setAddress} placeholder="Optional" maxLength={500} multiline />
      <Field
        label="Access notes"
        value={access}
        onChangeText={setAccess}
        placeholder="Who to ask, where to park, which entrance"
        help="Plain text. Avoid storing door or lockbox codes here."
        maxLength={500}
        multiline
      />
      {existing ? <Button kind="danger" label="Delete this building" onPress={remove} /> : null}
    </Screen>
  );
}
