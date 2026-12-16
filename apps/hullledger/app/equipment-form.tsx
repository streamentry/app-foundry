import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteEquipment, saveEquipment } from '../src/data/repository';
import { equipmentName, EQUIPMENT_KINDS, EQUIPMENT_LABELS, makeEquipment, MAX_NAME, MAX_TEXT, newId, savedAnnouncement, type EquipmentKind } from '../src/domain';
import { errorText, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { announce, hapticSuccess } from '../src/ui/haptics';
import { confirmDestructive } from '../src/ui/prompts';

export default function EquipmentForm() {
  const { vesselId, id } = useLocalSearchParams<{ vesselId: string; id?: string }>();
  const { records, refresh } = useRecords();
  const vessel = records.vessels.find((v) => v.id === vesselId);
  const existing = id ? records.equipment.find((q) => q.id === id) : undefined;

  const [kind, setKind] = useState<EquipmentKind>(existing?.kind ?? 'flares');
  const [label, setLabel] = useState(existing?.label ?? '');
  const [expires, setExpires] = useState<string | null>(existing?.expires ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!vessel) {
    return (
      <Screen>
        <Body>This vessel is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const save = async () => {
    setError(null);
    if (!expires) { setError('Enter the expiry date printed on the item or document.'); return; }
    try {
      setSaving(true);
      await saveEquipment(makeEquipment({ id: existing?.id ?? newId('eqp'), vesselId: vessel.id, kind, label, expires, notes }));
      hapticSuccess();
      announce(savedAnnouncement('equipment', Boolean(existing)));
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This date could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    const ok = await confirmDestructive(`Delete ${equipmentName(existing)}?`, 'This expiry date will be removed. This cannot be undone.', 'Delete');
    if (!ok) return;
    try {
      await deleteEquipment(existing.id);
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This date could not be deleted.'));
    }
  };

  return (
    <Screen footer={<Button icon={existing ? 'save' : 'add'} label={existing ? 'Save' : 'Add date'} accessibilityLabel={existing ? 'Save changes' : 'Add expiry date'} onPress={() => void save()} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{vessel.name}</Body>
      <Choice label="Item" options={EQUIPMENT_KINDS} labels={EQUIPMENT_LABELS} value={kind} onChange={setKind} />
      <Field
        label={kind === 'other' ? 'Name' : 'Name (optional)'}
        value={label}
        onChangeText={setLabel}
        placeholder={kind === 'other' ? 'e.g. Liferaft service' : `e.g. ${EQUIPMENT_LABELS[kind]} — cockpit locker`}
        maxLength={MAX_NAME}
      />
      <DateField label="Expiry date" value={expires} onChange={setExpires} />
      <Body muted>Copy the date from the label or document. HullLedger can't tell if equipment works or meets any rule.</Body>
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Where it's stowed, serial number, policy number…" multiline maxLength={MAX_TEXT} />
      {existing ? <Button kind="danger" icon="delete" label="Delete date" accessibilityLabel="Delete this expiry date" onPress={() => void remove()} /> : null}
    </Screen>
  );
}
