import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { saveTach } from '../src/data/repository';
import {
  applyTach, dateKey, daysBetween, isTachDecrease, newId, parseTenths, sortReadings, TACH_KIND_LABELS, tenthsInput,
  deviceDecimalSeparator,
} from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Missing, Screen, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { MIN_TARGET, space, tabular, useTailTheme } from '../src/ui/theme';
import { displayTenths } from '../src/ui/numbers';

const SEP = deviceDecimalSeparator();

export default function TachForm() {
  const { p } = useTailTheme();
  const { selected, readings, refresh } = useRecords();
  const [value, setValue] = useState(selected ? tenthsInput(selected.tachTenths, SEP) : '');
  const [date, setDate] = useState<string | null>(dateKey(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!selected) return <Missing text="Add an aircraft first." onClose={() => router.back()} />;
  const history = sortReadings(readings.filter((r) => r.aircraftId === selected.id)).slice(0, 8);

  const commit = async (tenths: number, when: string, correction: boolean) => {
    try {
      setSaving(true);
      const { aircraft, reading } = applyTach(selected, tenths, when, correction, newId('tr'));
      await saveTach(aircraft, reading);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This reading could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const submit = () => {
    setError(null);
    if (!date) { setError('Choose the date of the reading.'); return; }
    if (daysBetween(dateKey(new Date()), date) > 0) { setError('The date of a reading cannot be in the future.'); return; }
    let tenths: number | null;
    try { tenths = parseTenths(value, SEP); } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Enter hours like 1234.5'); return; }
    if (tenths === null) { setError('Enter the new tach reading.'); return; }
    if (!isTachDecrease(selected, tenths)) { void commit(tenths, date, false); return; }
    Alert.alert(
      'Record a corrected reading?',
      `The last reading was ${displayTenths(selected.tachTenths)} hr. ${displayTenths(tenths)} hr is lower. Only continue if the earlier figure was a mistake. Both readings stay in the history, and due figures will use the corrected one.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Record corrected reading', style: 'destructive', onPress: () => void commit(tenths, date, true) },
      ],
    );
  };

  return (
    <Screen footer={<Button label="Save reading" onPress={submit} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${selected.tail} · last reading ${displayTenths(selected.tachTenths)} hr on ${selected.tachDate}`}</Body>
      <Field label="New tach reading (hours)" value={value} onChangeText={setValue} keyboardType="decimal-pad" autoFocus maxLength={10}
        help="It must be at least the last reading. A lower figure asks you to confirm it is a correction." />
      <DateField label="Date of reading" value={date} onChange={setDate} maximumDate={new Date()} />
      <SectionLabel>Recent readings</SectionLabel>
      {history.map((r) => (
        <View key={r.id} style={[styles.row, { borderBottomColor: p.rule }]} accessible accessibilityLabel={`${r.date}, ${displayTenths(r.tenths)} hours, ${TACH_KIND_LABELS[r.kind]}`}>
          <Text style={[styles.date, tabular, { color: p.muted }]}>{r.date}</Text>
          <Text style={[styles.value, tabular, { color: p.ink }]}>{displayTenths(r.tenths)} hr</Text>
          <Text style={[styles.kind, { color: r.kind === 'correction' ? p.soon : p.muted }]}>{TACH_KIND_LABELS[r.kind]}</Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.m, minHeight: MIN_TARGET, borderBottomWidth: StyleSheet.hairlineWidth },
  date: { fontSize: 15 },
  value: { fontSize: 17, flex: 1 },
  kind: { fontSize: 14, fontWeight: '600' },
});
