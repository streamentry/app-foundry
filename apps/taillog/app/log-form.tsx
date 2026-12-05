import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveLog } from '../src/data/repository';
import {
  dateKey, daysBetween, dueLines, logMaintenance, newId, parseTenths, tenthsInput,
  deviceDecimalSeparator,
} from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Missing, Screen, SectionLabel } from '../src/ui/components';
import { CheckRow } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';
import { displayTenths } from '../src/ui/numbers';

const SEP = deviceDecimalSeparator();

export default function LogForm() {
  const { itemId } = useLocalSearchParams<{ itemId?: string }>();
  const { selected, dues, refresh } = useRecords();
  const [date, setDate] = useState<string | null>(dateKey(new Date()));
  const [tach, setTach] = useState(selected ? tenthsInput(selected.tachTenths, SEP) : '');
  const [description, setDescription] = useState('');
  const [by, setBy] = useState('');
  const [cert, setCert] = useState('');
  const [notes, setNotes] = useState('');
  const [chosen, setChosen] = useState<readonly string[]>(itemId ? [itemId] : []);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!selected) return <Missing text="Add an aircraft first." onClose={() => router.back()} />;

  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const today = dateKey(new Date());
  const entryTach = (() => { try { return parseTenths(tach, SEP); } catch { return null; } })();
  const lower = entryTach !== null && entryTach < selected.tachTenths;

  const save = async () => {
    setError(null);
    if (!date) { setError('Choose the date the work was done.'); return; }
    if (daysBetween(today, date) > 0) { setError('Log work once it has been done. The date cannot be in the future.'); return; }
    try {
      const tenths = parseTenths(tach, SEP);
      if (tenths === null) { setError('Enter the tach reading when the work was done.'); return; }
      setSaving(true);
      const items = dues.map((d) => d.item);
      const result = logMaintenance(selected, items, {
        id: newId('lg'), aircraftId: selected.id, date, tachTenths: tenths, description, performedBy: by, certNumber: cert,
        itemIds: chosen, notes,
      }, newId('tr'));
      await saveLog(result, result.items.filter((i) => chosen.includes(i.id)));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This entry could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label="Save entry" onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${selected.tail} · current tach ${displayTenths(selected.tachTenths)} hr`}</Body>
      <DateField label="Date of work" value={date} onChange={setDate} maximumDate={new Date()} />
      <Field label="Tach at the time (hours)" value={tach} onChangeText={setTach} keyboardType="decimal-pad" maxLength={10}
        help="A figure above the current tach also raises the current tach." />
      {lower ? <Banner text="This is below the current tach, so it is recorded as an earlier entry and the current tach stays as it is." /> : null}
      <Field label="What was done" value={description} onChangeText={setDescription} placeholder="e.g. Oil and filter change" multiline maxLength={500} autoFocus />
      <Field label="Performed by" value={by} onChangeText={setBy} placeholder="Optional: mechanic or shop" maxLength={80} />
      <Field label="Certificate number" value={cert} onChangeText={setCert} placeholder="Optional: as on the sign-off" maxLength={80} autoCapitalize="characters" autoCorrect={false}
        help="Free text. TailLog does not check it." />

      <SectionLabel>Items satisfied</SectionLabel>
      <Body muted>Ticked items take this date and tach as their last done, unless they already show a later date.</Body>
      {dues.length === 0 ? <Body muted>No items on this aircraft yet. You can still keep the entry as a record.</Body> : null}
      {dues.map((d) => (
        <CheckRow
          key={d.item.id}
          label={d.item.name}
          detail={dueLines(d).join(' · ') || 'No due date yet'}
          checked={chosen.includes(d.item.id)}
          onToggle={() => toggle(d.item.id)}
        />
      ))}
      <Field label="Parts and notes" value={notes} onChangeText={setNotes} placeholder="Optional: part numbers, quantities, findings" multiline maxLength={500} />
    </Screen>
  );
}
