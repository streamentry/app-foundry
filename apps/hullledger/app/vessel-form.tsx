import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { canAddAsset } from '@foundry/pro-access';
import { deleteVessel, saveVessel } from '../src/data/repository';
import { makeVessel, MAX_NAME, MAX_TEXT, newId, plural, savedAnnouncement, VESSEL_LABELS, VESSEL_TYPES, type VesselType } from '../src/domain';
import { errorText, PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { Banner, Button, Choice, Field, Screen } from '../src/ui/components';
import { announce, hapticSuccess } from '../src/ui/haptics';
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
      announce(savedAnnouncement('vessel', Boolean(existing)));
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
    <Screen footer={<Button icon={existing ? 'save' : 'add'} label={existing ? 'Save' : 'Add vessel'} onPress={() => void save()} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Vessel name" value={name} onChangeText={setName} placeholder="e.g. Sea Otter" maxLength={MAX_NAME} autoFocus={!existing} returnKeyType="done" />
      <Choice label="Type" options={VESSEL_TYPES} labels={VESSEL_LABELS} value={type} onChange={setType} />
      <Field
        label="Registration or hull ID (optional)"
        value={registration}
        onChangeText={setRegistration}
        autoCapitalize="characters"
        maxLength={MAX_NAME}
        help="For your reference only. Never looked up or checked."
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Engine model, mooring, storage…" multiline maxLength={MAX_TEXT} />
      {existing ? (
        <Button kind="danger" icon="delete" label="Delete vessel" accessibilityLabel="Delete vessel and its records" hint="Removes the whole ledger from this device" onPress={() => void remove()} />
      ) : null}
    </Screen>
  );
}
