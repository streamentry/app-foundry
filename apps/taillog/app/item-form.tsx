import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteItem, saveItem } from '../src/data/repository';
import { deviceDecimalSeparator, makeItem, newId, parseTenths, STARTER_CAPTION, tenthsInput } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Missing, Screen } from '../src/ui/components';
import { ToggleRow } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';

const SEP = deviceDecimalSeparator();

function parseMonths(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d{1,3}$/.test(raw)) throw new RangeError('Enter months as a whole number, such as 12');
  return Number(raw);
}

export default function ItemForm() {
  const { aircraftId, id } = useLocalSearchParams<{ aircraftId: string; id?: string }>();
  const { aircraft, items, refresh } = useRecords();
  const plane = aircraft.find((a) => a.id === aircraftId);
  const existing = id ? items.find((i) => i.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [hours, setHours] = useState(existing?.intervalTenths != null ? tenthsInput(existing.intervalTenths, SEP) : '');
  const [months, setMonths] = useState(existing?.intervalMonths != null ? String(existing.intervalMonths) : '');
  const [eom, setEom] = useState(existing?.endOfMonth ?? false);
  const [doneDate, setDoneDate] = useState<string | null>(existing?.lastDoneDate ?? null);
  const [doneTach, setDoneTach] = useState(existing?.lastDoneTenths != null ? tenthsInput(existing.lastDoneTenths, SEP) : '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!plane || (id && !existing)) return <Missing text="This item or aircraft is no longer in your records." onClose={() => router.back()} />;

  const save = async () => {
    setError(null);
    try {
      const intervalMonths = parseMonths(months);
      const item = makeItem({
        id: existing?.id ?? newId('it'), aircraftId: plane.id, name, intervalTenths: parseTenths(hours, SEP), intervalMonths,
        endOfMonth: intervalMonths !== null && eom, lastDoneDate: doneDate, lastDoneTenths: parseTenths(doneTach, SEP),
        starter: false, notes,
      });
      setSaving(true);
      await saveItem(item);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This item could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(
      `Delete ${existing.name}?`,
      'The item and its due dates are removed. Logbook entries that mention it keep their text. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete item', style: 'destructive', onPress: async () => {
            try {
              await deleteItem(existing.id);
              await refresh();
              router.dismissAll();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This item could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add item'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{plane.tail}</Body>
      {existing?.starter ? <Banner text={`${STARTER_CAPTION}. Saving marks the intervals as yours.`} /> : null}
      <Field label="Item name" value={name} onChangeText={setName} placeholder="e.g. Oil change" maxLength={80} autoFocus={!existing} />
      <Field label="Interval in hours" value={hours} onChangeText={setHours} keyboardType="decimal-pad" placeholder="Optional, e.g. 50"
        help="Hours between jobs, from your own records or your mechanic." maxLength={9} />
      <Field label="Interval in months" value={months} onChangeText={setMonths} keyboardType="number-pad" placeholder="Optional, e.g. 12"
        help="Calendar months between jobs." maxLength={3} />
      <ToggleRow label="Due at end of calendar month" value={eom && months.trim() !== ''} onChange={setEom} disabled={months.trim() === ''}
        help="When on, the due date moves to the last day of its month. It needs an interval in months." />
      <DateField label="Last done" value={doneDate} onChange={setDoneDate} optional maximumDate={new Date()} />
      <Field label="Tach at last done (hours)" value={doneTach} onChangeText={setDoneTach} keyboardType="decimal-pad" placeholder="Optional" maxLength={10} />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional" multiline maxLength={500} />
      {existing ? <Button kind="danger" label="Delete this item" onPress={remove} /> : null}
    </Screen>
  );
}
