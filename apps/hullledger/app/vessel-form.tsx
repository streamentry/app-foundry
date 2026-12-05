import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { canAddAsset } from '@foundry/pro-access';
import { deleteVessel, saveVessel } from '../src/data/repository';
import { makeVessel, MAX_NAME, MAX_TEXT, newId, plural, VESSEL_LABELS, VESSEL_TYPES, type VesselType } from '../src/domain';
import { errorText, PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { confirmDestructive } from '../src/ui/prompts';

export default function VesselForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, refresh, today } = useRecords();
  const pro = usePro();
  const existing = id ? records.vessels.find((v) => v.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<VesselType>(existing?.type ?? 'powerboat');
  const [registration, setRegistration] = useState(existing?.registration ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    if (!existing && !canAddAsset(PRO_PLAN, records.vessels.length, pro.isPro).allowed) {
      router.replace({ pathname: '/pro', params: { reason: 'vessels' } });
      return;
    }
    try {
      setSaving(true);
      const vessel = makeVessel({
        id: existing?.id ?? newId('ves'), name, type, registration, notes, checklistStarted: existing?.checklistStarted ?? today,
      });
      await saveVessel(vessel);
      hapticSuccess();
      await refresh();
      if (existing) router.back();
      else router.replace({ pathname: '/vessel/[id]', params: { id: vessel.id } });
    } catch (e: unknown) {
      setError(errorText(e, 'This vessel could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    const itemIds = new Set(records.items.filter((i) => i.vesselId === existing.id).map((i) => i.id));
    const parts = [
      plural(itemIds.size, 'service item'),
      plural(records.entries.filter((e) => itemIds.has(e.itemId)).length, 'logged service'),
      plural(records.readings.filter((r) => r.vesselId === existing.id).length, 'meter reading'),
      plural(records.equipment.filter((q) => q.vesselId === existing.id).length, 'equipment date'),
      plural(records.checklist.filter((c) => c.vesselId === existing.id).length, 'launch-prep line'),
    ];
    const ok = await confirmDestructive(
      `Delete ${existing.name}?`,
      `This also deletes ${parts.join(', ')}. This cannot be undone.`,
      'Delete vessel',
    );
    if (!ok) return;
    try {
      await deleteVessel(existing.id);
      await refresh();
      router.dismissTo('/');
    } catch (e: unknown) {
      setError(errorText(e, 'This vessel could not be deleted.'));
    }
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add vessel'} onPress={() => void save()} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Vessel name" value={name} onChangeText={setName} placeholder="e.g. Sea Otter" maxLength={MAX_NAME} autoFocus={!existing} returnKeyType="done" />
      <Choice label="Type" options={VESSEL_TYPES} labels={VESSEL_LABELS} value={type} onChange={setType} />
      <Field
        label="Registration or hull ID (optional)"
        value={registration}
        onChangeText={setRegistration}
        autoCapitalize="characters"
        maxLength={MAX_NAME}
        help="Kept as you type it, for your reference. HullLedger does not look it up or check it."
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Engine model, mooring, storage…" multiline maxLength={MAX_TEXT} />
      {existing ? (
        <>
          <Body muted>Deleting a vessel removes its whole ledger from this device.</Body>
          <Button kind="danger" label="Delete vessel and its records" onPress={() => void remove()} />
        </>
      ) : null}
    </Screen>
  );
}
