import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { deleteReading, saveReading } from '../src/data/repository';
import { savedMessage, warningToAnnounce } from '../src/domain/announce';
import { meterHint } from '../src/domain/meter-hint';
import { spokenText } from '../src/domain/spoken';
import {
  checkMeterOrder, currentMeter, dateKey, describeMeterConflict, formatWhole, makeReading, MAX_HOURS, MAX_ODOMETER,
  METER_LABELS, meterObservations, meterUnit, METERS, newId, parseWhole, type Meter,
} from '../src/domain/rig';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, EmptyState, Field, IconButton, Screen, SectionLabel } from '../src/ui/components';
import { announce, hapticSuccess } from '../src/ui/haptics';
import { fonts, METER_ICON, MIN_TARGET, space, useAtlasTheme } from '../src/ui/theme';

const HISTORY_LIMIT = 30;

export default function MeterLog() {
  const { p } = useAtlasTheme();
  const params = useLocalSearchParams<{ rigId: string; meter: string }>();
  const { rigs, components, entries, readings, refresh } = useRecords();
  const rig = rigs.find((r) => r.id === params.rigId);
  const meter = (METERS as readonly string[]).includes(params.meter) ? params.meter as Meter : null;

  const [date, setDate] = useState<string | null>(dateKey(new Date()));
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Hooks run before the early return; the hint is null until the meter and rig are known.
  const observations = rig && meter ? meterObservations(rig.id, meter, readings, components, entries) : [];
  const hint = rig && meter ? meterHint({ text: value, date, observations, meter, unit: rig.distanceUnit }) : null;
  const hintTone = hint?.tone ?? null;
  const hintText = hint?.text ?? null;
  const lastWarning = useRef<string | null>(null);
  useEffect(() => {
    const warning = hintTone && hintText ? { tone: hintTone, text: hintText } : null;
    const next = warningToAnnounce(lastWarning.current, warning);
    if (next !== null) {
      lastWarning.current = next;
      announce(spokenText(next));
    } else if (hintTone !== 'warn') {
      lastWarning.current = null;
    }
  }, [hintTone, hintText]);

  if (!rig || !meter) {
    return (
      <Screen>
        <Body>This meter is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const unit = meterUnit(meter, rig.distanceUnit);
  const current = currentMeter(observations);
  const recent = [...observations].reverse().slice(0, HISTORY_LIMIT);

  const save = async () => {
    setError(null);
    if (!date) { setError('Choose the date of the reading.'); return; }
    try {
      setSaving(true);
      const parsed = parseWhole(value, METER_LABELS[meter], meter === 'odometer' ? MAX_ODOMETER : MAX_HOURS);
      if (parsed === null) { setError('Enter the reading shown on the meter.'); return; }
      const reading = makeReading({ id: newId('mtr'), rigId: rig.id, meter, date, value: parsed });
      const conflict = describeMeterConflict(checkMeterOrder({ date, value: parsed }, observations), meter, rig.distanceUnit);
      if (conflict) {
        const ok = await new Promise<boolean>((resolve) => Alert.alert(
          'Meter would go backwards',
          `${conflict}\n\nSave anyway only if the gauge was replaced or an earlier entry was wrong.`,
          [{ text: 'Go back and fix', style: 'cancel', onPress: () => resolve(false) }, { text: 'Save anyway', style: 'destructive', onPress: () => resolve(true) }],
          { cancelable: true, onDismiss: () => resolve(false) },
        ));
        if (!ok) return;
      }
      await saveReading(reading);
      hapticSuccess();
      announce(savedMessage('reading'));
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This reading could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = (id: string, label: string) => {
    Alert.alert('Delete this reading?', `${label} will be removed. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteReading(id);
            await refresh();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This reading could not be deleted.');
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button icon="save" label="Save reading" onPress={save} disabled={saving} />}>
      <Stack.Screen options={{ title: METER_LABELS[meter] }} />
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${rig.name} · now ${current ? `${formatWhole(current.value)} ${unit} (${current.date})` : 'no reading yet'}`}</Body>
      <DateField label="Date of reading" value={date} onChange={setDate} />
      <Field label={`Reading (${unit})`} value={value} onChangeText={setValue} keyboardType="number-pad" placeholder={current ? formatWhole(current.value) : 'e.g. 42,180'}
        maxLength={11} autoFocus
        error={hint?.tone === 'warn' ? hint.text : null}
        help={hint?.tone === 'warn' ? undefined : (hint?.text ?? 'Whole numbers. RigAtlas asks before saving a lower value.')} />

      <SectionLabel>{`Recent · ${observations.length}`}</SectionLabel>
      {recent.length === 0 ? <EmptyState icon={METER_ICON[meter]} title="No readings yet." /> : null}
      {recent.map((o) => {
        const label = `${formatWhole(o.value)} ${unit} on ${o.date}`;
        return (
          <View key={`${o.source}-${o.id}`} style={[styles.row, { borderColor: p.grid }]}>
            <View style={styles.rowBody}>
              <Text style={[styles.value, { color: p.ink }]}>{`${formatWhole(o.value)} ${unit}`}</Text>
              <Text style={[styles.meta, { color: p.muted }]}>{o.source === 'service' ? `${o.date} · from a service entry` : o.date}</Text>
            </View>
            {o.source === 'reading' ? (
              <IconButton icon="delete" tone="danger" label={spokenText(`Delete reading ${label}`)} onPress={() => remove(o.id, label)} />
            ) : null}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, minHeight: MIN_TARGET + 8, gap: space.m },
  rowBody: { flex: 1, paddingVertical: space.s },
  value: { fontFamily: fonts.mono, fontSize: 18, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 14 },
});
