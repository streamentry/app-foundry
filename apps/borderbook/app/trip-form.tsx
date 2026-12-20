import { useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { Banner, Button, Screen } from '../src/ui/components';
import { saveTrip, deleteTrip } from '../src/data/repository';
import { defaultExit, describeTrip, endTripOn, findTripConflict, makeTrip, newId, summarizeRules, tripSavedMessage, tripSpanText, type Trip } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { confirm } from '../src/ui/confirm';
import { dateText } from '../src/ui/format';
import { DateField, Field, Toggle } from '../src/ui/fields';
import { PlaceField } from '../src/ui/PlaceFields';
import { PlanPreview } from '../src/ui/PlanPreview';
import { useFormSave } from '../src/ui/useFormSave';
import { space, useBorderTheme } from '../src/ui/theme';

/** Candidate trip from the form, or the reason it cannot be saved yet. Overlaps name the trip they clash with. */
function check(draft: Trip, others: readonly Trip[], today: string): { trip: Trip | null; error: string | null } {
  try {
    const trip = makeTrip(draft, today);
    const clash = findTripConflict(trip, others);
    return clash ? { trip: null, error: `This overlaps your trip to ${describeTrip(clash)}` } : { trip, error: null };
  } catch (e: unknown) {
    return { trip: null, error: e instanceof Error ? e.message : 'These dates cannot be saved.' };
  }
}

export default function TripForm() {
  const { id, planned } = useLocalSearchParams<{ id?: string; planned?: string }>();
  const { records, summaries, today } = useApp();
  const { p } = useBorderTheme();
  const existing = id ? records.trips.find((t) => t.id === id) : undefined;
  const isPlanned = existing ? existing.planned : planned === '1';
  const [place, setPlace] = useState<string | null>(existing?.place ?? null);
  const [entry, setEntry] = useState<string>(existing?.entry ?? today);
  const [exit, setExit] = useState<string | null>(existing ? (existing.exit ?? defaultExit(existing.entry, today)) : isPlanned ? null : today);
  const [still, setStill] = useState(existing ? existing.exit === null : false);
  const [note, setNote] = useState(existing?.note ?? '');
  const [touched, setTouched] = useState(false);
  const { error, setError, busy, save } = useFormSave();
  const tripId = useMemo(() => existing?.id ?? newId('t'), [existing?.id]);

  const draft: Trip = { id: tripId, place: place ?? '', entry, exit: still && !isPlanned ? null : exit ?? entry, note, planned: isPlanned };
  const others = records.trips.filter((t) => t.id !== tripId);
  const checked = place ? check(draft, others, today) : { trip: null, error: 'Choose a place' };
  const shown = error ?? (touched ? checked.error : null);
  const spanText = tripSpanText(draft, today);

  /** Saves, then speaks the rule changes. The announcement runs only after the save succeeds. */
  const persist = (trip: Trip) => save(async () => {
    await saveTrip(trip, today);
    const after = summarizeRules(records.rules, [...others, trip], today, records.settings.nearDays);
    AccessibilityInfo.announceForAccessibility(tripSavedMessage(summaries, after, trip.planned));
  }, 'This trip could not be saved.');

  const submit = () => {
    setTouched(true);
    if (!checked.trip) return;
    void persist(checked.trip);
  };

  /** Closes an open trip on today's date, through the same conflict check and save as Save trip. */
  const endToday = () => {
    if (!existing) return;
    setTouched(true);
    if (!place) return;
    let ended: Trip;
    try {
      ended = endTripOn({ ...existing, place, entry, note }, today);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This trip cannot be ended.');
      return;
    }
    const result = check(ended, others, today);
    if (!result.trip) {
      setError(result.error ?? 'This trip cannot be ended.');
      return;
    }
    void persist(result.trip);
  };

  const changeStill = (value: boolean) => {
    setStill(value);
    if (!value && exit === null) setExit(defaultExit(entry, today));
  };

  const openTrip = existing !== undefined && existing.exit === null && !existing.planned;

  const remove = async () => {
    if (!existing) return;
    await save(() => deleteTrip(existing.id), 'This trip could not be deleted.', () => confirm('Delete this trip?', `${describeTrip(existing)} will be removed. Day counts update at once.`, 'Delete'));
  };

  return (
    <Screen footer={<Button icon="save" label={isPlanned ? 'Save plan' : 'Save trip'} accessibilityLabel={isPlanned ? 'Save planned trip' : 'Save trip'} onPress={submit} disabled={busy} />}>
      {shown ? <Banner tone="error" text={shown} onDismiss={() => { setError(null); setTouched(false); }} /> : null}
      <PlaceField label="Place" value={place} onChange={setPlace} />
      <DateField label="Entry date" value={entry} onChange={(v) => { if (v) setEntry(v); }} />
      {isPlanned ? null : <Toggle label="Still there" value={still} onChange={changeStill} help="An open trip counts through today." />}
      {openTrip ? <Button kind="quiet" icon="ok" label="End today" accessibilityLabel={`End this trip today, ${dateText(today)}`} onPress={endToday} disabled={busy} /> : null}
      {still && !isPlanned ? null : <DateField label="Exit date" value={exit ?? entry} onChange={setExit} />}
      {spanText ? (
        <View accessible accessibilityRole="text" accessibilityLabel={spanText} style={styles.span}>
          <Icon name="calendar" size={16} color={p.muted} />
          <Text style={[styles.spanText, { color: p.muted }]}>{spanText}</Text>
        </View>
      ) : null}
      <Field label="Note" icon="note" value={note} onChangeText={setNote} maxLength={200} help="Optional. No passport or account numbers." />
      {isPlanned && checked.trip ? <PlanPreview candidate={checked.trip} records={records} today={today} /> : null}
      {existing ? <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this trip" onPress={() => void remove()} disabled={busy} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  span: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m, paddingHorizontal: space.xs },
  spanText: { flex: 1, fontSize: 14 },
});
