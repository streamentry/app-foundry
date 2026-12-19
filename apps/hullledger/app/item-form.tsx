import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteServiceItem, saveServiceItem } from '../src/data/repository';
import {
  makeServiceItem, MAX_INTERVAL_HOURS, MAX_INTERVAL_MONTHS, MAX_NAME, MAX_TEXT, newId, plural, SERVICE_KINDS, SERVICE_LABELS,
  savedAnnouncement, serviceName, type ServiceKind,
} from '../src/domain';
import { errorText, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, Field, Screen } from '../src/ui/components';
import { announce, hapticSuccess } from '../src/ui/haptics';
import { confirmDestructive } from '../src/ui/prompts';

function wholeOrNull(text: string, max: number, label: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const n = Number(t);
  if (!/^\d+$/.test(t) || n < 1 || n > max) throw new RangeError(`${label} must be a whole number from 1 to ${max}.`);
  return n;
}

export default function ServiceItemForm() {
  const { vesselId, id } = useLocalSearchParams<{ vesselId: string; id?: string }>();
  const { records, refresh } = useRecords();
  const vessel = records.vessels.find((v) => v.id === vesselId);
  const existing = id ? records.items.find((i) => i.id === id) : undefined;

  const [kind, setKind] = useState<ServiceKind>(existing?.kind ?? 'engine-oil');
  const [label, setLabel] = useState(existing?.label ?? '');
  const [months, setMonths] = useState(existing?.intervalMonths ? String(existing.intervalMonths) : '');
  const [hours, setHours] = useState(existing?.intervalHours ? String(existing.intervalHours) : '');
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
    try {
      setSaving(true);
      const item = makeServiceItem({
        id: existing?.id ?? newId('itm'), vesselId: vessel.id, kind, label, notes,
        intervalMonths: wholeOrNull(months, MAX_INTERVAL_MONTHS, 'Months'),
        intervalHours: wholeOrNull(hours, MAX_INTERVAL_HOURS, 'Engine hours'),
      });
      await saveServiceItem(item);
      hapticSuccess();
      announce(savedAnnouncement('item', Boolean(existing)));
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This item could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    const count = records.entries.filter((e) => e.itemId === existing.id).length;
    const ok = await confirmDestructive(
      `Delete ${serviceName(existing)}?`,
      count ? `This also deletes ${plural(count, 'logged service')}. This cannot be undone.` : 'This cannot be undone.',
      'Delete',
    );
    if (!ok) return;
    try {
      await deleteServiceItem(existing.id);
      await refresh();
      router.dismissTo({ pathname: '/vessel/[id]', params: { id: vessel.id } });
    } catch (e: unknown) {
      setError(errorText(e, 'This item could not be deleted.'));
    }
  };

  return (
    <Screen footer={<Button icon={existing ? 'save' : 'add'} label={existing ? 'Save' : 'Add item'} accessibilityLabel={existing ? 'Save changes' : 'Add service item'} onPress={() => void save()} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{vessel.name}</Body>
      <Choice label="What gets serviced" options={SERVICE_KINDS} labels={SERVICE_LABELS} value={kind} onChange={setKind} />
      <Field
        label={kind === 'other' ? 'Name' : 'Name (optional)'}
        value={label}
        onChangeText={setLabel}
        placeholder={kind === 'other' ? 'e.g. Raw-water strainer' : `e.g. ${SERVICE_LABELS[kind]} — port engine`}
        maxLength={MAX_NAME}
      />
      <Field
        label="Every … months"
        value={months}
        onChangeText={(t) => setMonths(t.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        placeholder="Optional"
        maxLength={3}
      />
      <Field
        label="Every … engine hours"
        value={hours}
        onChangeText={(t) => setHours(t.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        placeholder="Optional"
        maxLength={5}
        help="Set one or both; whichever comes first is due."
      />
      <Body muted>Use intervals from your manual or mechanic. HullLedger suggests none.</Body>
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Oil grade, filter part number…" multiline maxLength={MAX_TEXT} />
      {existing ? <Button kind="danger" icon="delete" label="Delete item" accessibilityLabel="Delete item and its log" onPress={() => void remove()} /> : null}
    </Screen>
  );
}
