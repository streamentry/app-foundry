import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { createAircraft, deleteAircraft, saveAircraft } from '../src/data/repository';
import {
  dateKey, DEFAULT_LEAD_DAYS, DEFAULT_LEAD_TENTHS, makeAircraft, makeItem, newId, parseTenths, STARTER_CAPTION, STARTER_ITEMS,
  tenthsInput, type Aircraft, type MaintItem,
  deviceDecimalSeparator, localizeNumberText,
} from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Field, Missing, Screen, SectionLabel } from '../src/ui/components';
import { CheckRow } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';

const SEP = deviceDecimalSeparator();

function parseDays(text: string): number {
  if (!/^\d{1,3}$/.test(text.trim())) throw new RangeError('Enter the days warning as a whole number, such as 30');
  return Number(text.trim());
}

function starterSummary(key: string): string {
  const s = STARTER_ITEMS.find((x) => x.key === key);
  if (!s) return '';
  const parts = [
    s.intervalTenths !== null ? `${tenthsInput(s.intervalTenths, SEP)} hr` : '',
    s.intervalMonths !== null ? `${s.intervalMonths} months${s.endOfMonth ? ', end of month' : ''}` : '',
  ].filter(Boolean);
  return parts.length ? `${parts.join(' · ')} — ${STARTER_CAPTION}` : `You set the interval — ${STARTER_CAPTION}`;
}

export default function AircraftForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { aircraft, select, refresh } = useRecords();
  const existing = id ? aircraft.find((a) => a.id === id) : undefined;
  const today = dateKey(new Date());

  const [tail, setTail] = useState(existing?.tail ?? '');
  const [makeModel, setMakeModel] = useState(existing?.makeModel ?? '');
  const [serial, setSerial] = useState(existing?.serial ?? '');
  const [engineNote, setEngineNote] = useState(existing?.engineNote ?? '');
  const [tach, setTach] = useState('');
  const [leadHours, setLeadHours] = useState(tenthsInput(existing?.leadTenths ?? DEFAULT_LEAD_TENTHS, SEP));
  const [leadDays, setLeadDays] = useState(String(existing?.leadDays ?? DEFAULT_LEAD_DAYS));
  const [chosen, setChosen] = useState<readonly string[]>(STARTER_ITEMS.map((s) => s.key));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (id && !existing) return <Missing text="This aircraft is no longer in your records." onClose={() => router.back()} />;

  const toggle = (key: string) => setChosen((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));

  const build = (planeId: string, tachTenths: number, tachDate: string): Aircraft => makeAircraft({
    id: planeId, tail, makeModel, serial, engineNote, tachTenths, tachDate,
    leadTenths: parseTenths(leadHours, SEP) ?? DEFAULT_LEAD_TENTHS, leadDays: parseDays(leadDays),
  });

  const starters = (planeId: string): MaintItem[] => STARTER_ITEMS.filter((s) => chosen.includes(s.key)).map((s) => makeItem({
    id: newId('it'), aircraftId: planeId, name: s.name, intervalTenths: s.intervalTenths, intervalMonths: s.intervalMonths,
    endOfMonth: s.endOfMonth, lastDoneDate: null, lastDoneTenths: null, starter: true, notes: '',
  }));

  const save = async () => {
    setError(null);
    try {
      const normalised = tail.trim().toUpperCase();
      if (aircraft.some((a) => a.tail === normalised && a.id !== existing?.id)) throw new RangeError('That tail number is already in TailLog.');
      setSaving(true);
      if (existing) {
        await saveAircraft(build(existing.id, existing.tachTenths, existing.tachDate));
        hapticSuccess();
        await refresh();
        router.back();
        return;
      }
      const startTach = parseTenths(tach, SEP);
      if (startTach === null) throw new RangeError('Enter the current tach reading, such as 1234.5');
      const planeId = newId('ac');
      const plane = build(planeId, startTach, today);
      await createAircraft(plane, starters(planeId), { id: newId('tr'), aircraftId: planeId, date: today, tenths: startTach, kind: 'reading' });
      select(planeId);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This aircraft could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(
      `Delete ${existing.tail}?`,
      'The aircraft, all of its items, its logbook entries and its tach readings will be removed from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete aircraft', style: 'destructive', onPress: async () => {
            try {
              await deleteAircraft(existing.id);
              await refresh();
              router.dismissAll();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This aircraft could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add aircraft'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Tail number" value={tail} onChangeText={setTail} placeholder="e.g. N123AB" autoCapitalize="characters" autoCorrect={false} maxLength={12} autoFocus={!existing} />
      <Field label="Make and model" value={makeModel} onChangeText={setMakeModel} placeholder="Optional" maxLength={80} />
      <Field label="Serial number" value={serial} onChangeText={setSerial} placeholder="Optional" maxLength={80} autoCapitalize="characters" autoCorrect={false} />
      <Field label="Engine note" value={engineNote} onChangeText={setEngineNote} placeholder="Optional: engine type, overhaul notes" multiline maxLength={500} />
      {!existing ? (
        <Field
          label="Current tach (hours)" value={tach} onChangeText={setTach} keyboardType="decimal-pad" placeholder={localizeNumberText('e.g. 1234.5', SEP)}
          help="Read it off the tach or Hobbs. One decimal place; TailLog stores exact tenths." maxLength={10}
        />
      ) : null}
      <Field label="Due soon when hours left is at most" value={leadHours} onChangeText={setLeadHours} keyboardType="decimal-pad" maxLength={9} help="Hours. Your own warning threshold." />
      <Field label="Due soon when days left is at most" value={leadDays} onChangeText={setLeadDays} keyboardType="number-pad" maxLength={3} help="Days. Also used for the optional reminder." />

      {!existing ? (
        <>
          <SectionLabel>Starter items</SectionLabel>
          <Body muted>Tick the items to start with. They are editable starting points, not requirements; you can change or delete any of them.</Body>
          {STARTER_ITEMS.map((s) => (
            <CheckRow key={s.key} label={s.name} detail={starterSummary(s.key)} checked={chosen.includes(s.key)} onToggle={() => toggle(s.key)} />
          ))}
        </>
      ) : <Button kind="danger" label="Delete this aircraft" onPress={remove} />}
    </Screen>
  );
}
