import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { canAddAsset } from '@foundry/pro-access';
import { deleteRig, saveRig } from '../src/data/repository';
import { DISTANCE_UNITS, makeRig, newId, RIG_KINDS, RIG_LABELS, UNIT_LABELS, type DistanceUnit, type RigKind } from '../src/domain/rig';
import { canChangeDistanceUnit } from '../src/domain/records';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { Banner, Button, Choice, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function RigForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { rigs, components, entries, readings, refresh, selectRig } = useRecords();
  const pro = usePro();
  const existing = id ? rigs.find((r) => r.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<RigKind>(existing?.kind ?? 'classC');
  const [unit, setUnit] = useState<DistanceUnit>(existing?.distanceUnit ?? 'mi');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const unitLocked = existing ? !canChangeDistanceUnit(existing.id, components, entries, readings) : false;

  const save = async () => {
    setError(null);
    if (!existing && !canAddAsset(PRO_PLAN, rigs.length, pro.isPro).allowed) {
      router.replace({ pathname: '/pro', params: { reason: 'rigs' } });
      return;
    }
    if (existing && unitLocked && unit !== existing.distanceUnit) {
      setError('The distance unit cannot change after odometer readings or distance intervals are recorded.');
      return;
    }
    try {
      setSaving(true);
      const rig = makeRig({ id: existing?.id ?? newId('rig'), name, kind, distanceUnit: unit, notes });
      await saveRig(rig);
      hapticSuccess();
      await refresh();
      if (!existing) selectRig(rig.id);
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This rig could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const ownComponents = components.filter((c) => c.rigId === existing.id);
    const ids = new Set(ownComponents.map((c) => c.id));
    const logs = entries.filter((e) => ids.has(e.componentId)).length;
    Alert.alert(
      `Delete ${existing.name}?`,
      `This also deletes ${ownComponents.length} component${ownComponents.length === 1 ? '' : 's'}, ${logs} service log${logs === 1 ? '' : 's'}, its meter readings and checklists. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete rig', style: 'destructive', onPress: async () => {
            try {
              await deleteRig(existing.id);
              await refresh();
              router.dismissTo('/');
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This rig could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button icon="save" label={existing ? 'Save' : 'Add rig'} accessibilityLabel={existing ? 'Save changes' : undefined} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Rig name" value={name} onChangeText={setName} placeholder="e.g. Big Blue, 2019 Class C" maxLength={60} autoFocus={!existing} returnKeyType="done" />
      <Choice label="Rig type" options={RIG_KINDS} labels={RIG_LABELS} value={kind} onChange={setKind} />
      <Choice
        label="Distance unit"
        options={DISTANCE_UNITS}
        labels={UNIT_LABELS}
        value={unit}
        onChange={setUnit}
        disabled={unitLocked}
        help={unitLocked
          ? 'Locked: records already use this unit.'
          : 'Used for the odometer and distance intervals.'}
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="VIN location, chassis, tire size…" multiline maxLength={500} />
      {existing ? <Button kind="danger" icon="delete" label="Delete rig" accessibilityLabel="Delete rig and all its records" onPress={remove} /> : null}
    </Screen>
  );
}
