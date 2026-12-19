import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { deleteReading, saveReading } from '../src/data/repository';
import {
  formatHours, hintAnnouncement, isAfter, makeReading, meterHintFor, meterHintIsWarning, meterHintText, meterPoints, newId, parseHours,
  savedAnnouncement, spokenText, type MeterHint,
} from '../src/domain';
import { errorText, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Screen, SectionLabel } from '../src/ui/components';
import { announce, hapticSuccess } from '../src/ui/haptics';
import { confirmDestructive, decideMeter } from '../src/ui/prompts';
import { MIN_TARGET, soundingText, space, toneColor, useChartTheme } from '../src/ui/theme';


const RECENT = 12;

export default function ReadingForm() {
  const { p } = useChartTheme();
  const { vesselId, id } = useLocalSearchParams<{ vesselId: string; id?: string }>();
  const { records, refresh, today } = useRecords();
  const vessel = records.vessels.find((v) => v.id === vesselId);
  const existing = id ? records.readings.find((r) => r.id === id) : undefined;
  const points = vessel ? meterPoints(vessel.id, records.readings, records.entries, records.items) : [];

  const [date, setDate] = useState<string | null>(existing?.date ?? today);
  const [hours, setHours] = useState(existing ? formatHours(existing.tenths) : '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const hint = vessel ? meterHintFor(points, existing?.id ?? '__new__', date, hours, existing?.meterReset ?? false) : null;
  const hintText = hint ? meterHintText(hint) : '';
  const warn = hint ? meterHintIsWarning(hint) : false;

  // VoiceOver ignores live regions, so a warning that just appeared is spoken explicitly.
  // Runs after every render; hintAnnouncement only returns text when the warning changes.
  const lastHint = useRef<MeterHint | null>(null);
  useEffect(() => {
    const text = hintAnnouncement(lastHint.current, hint);
    lastHint.current = hint;
    if (text) announce(spokenText(text));
  });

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
    if (!date) { setError('Choose the date of the reading.'); return; }
    if (isAfter(date, today)) { setError('A reading cannot be dated in the future.'); return; }
    try {
      setSaving(true);
      const tenths = parseHours(hours);
      if (tenths === null) { setError('Enter the hours shown on the meter.'); return; }
      const readingId = existing?.id ?? newId('mtr');
      const decision = await decideMeter(points, { id: readingId, date, tenths }, 'reading', existing?.meterReset ?? false);
      if (decision === 'cancel') return;
      await saveReading(makeReading({ id: readingId, vesselId: vessel.id, date, tenths, meterReset: decision === 'save-reset' }));
      hapticSuccess();
      announce(savedAnnouncement('reading', Boolean(existing)));
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This reading could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    const ok = await confirmDestructive('Delete this reading?', `${formatHours(existing.tenths)} h on ${existing.date} will be removed.`, 'Delete');
    if (!ok) return;
    try {
      await deleteReading(existing.id);
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'This reading could not be deleted.'));
    }
  };

  const recent = [...points].reverse().slice(0, RECENT);
  return (
    <Screen footer={<Button icon={existing ? 'save' : 'gauge'} label={existing ? 'Save reading' : 'Log reading'} onPress={() => void save()} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${vessel.name} · engine hour meter`}</Body>
      <DateField label="Date read" value={date} onChange={setDate} maximumDate={new Date()} />
      <Field label="Hours on the meter" value={hours} onChangeText={setHours} keyboardType="decimal-pad" placeholder="e.g. 1,234.5" maxLength={9} autoFocus={!existing}
        help="Exactly as the meter shows. A lower number asks for confirmation." />
      {hint ? (
        <View style={styles.hint} accessible accessibilityLiveRegion="polite" accessibilityLabel={spokenText(hintText)}>
          <Icon name={warn ? 'warning' : 'gauge'} size={16} color={warn ? toneColor(p, 'soon') : p.muted} />
          <Text style={[styles.hintText, { color: warn ? toneColor(p, 'soon') : p.muted }]}>{hintText}</Text>
        </View>
      ) : null}
      {existing ? <Button kind="danger" icon="delete" label="Delete reading" accessibilityLabel="Delete this reading" onPress={() => void remove()} /> : null}

      {!existing && recent.length > 0 ? (
        <>
          <SectionLabel>Recent meter values</SectionLabel>
          {recent.map((pt) => {
            const label = `${pt.date} · ${formatHours(pt.tenths)} h${pt.reset ? ' · meter reset' : ''}${pt.source === 'service' ? ' · from a service log' : ''}`;
            return pt.source === 'reading' ? (
              <Pressable key={pt.id} accessibilityRole="button" accessibilityLabel={spokenText(label)} accessibilityHint="Edit this reading"
                onPress={() => router.push({ pathname: '/reading-form', params: { vesselId: vessel.id, id: pt.id } })}
                style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.depth : 'transparent' }]}>
                <Text style={[styles.rowText, { color: p.ink }]}>{label}</Text>
              </Pressable>
            ) : (
              <Text key={pt.id} style={[styles.row, styles.rowText, { color: p.muted, borderBottomColor: p.rule }]}>{label}</Text>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.s },
  rowText: { ...soundingText, fontSize: 16 },
  hint: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  hintText: { flexShrink: 1, fontSize: 14, lineHeight: 19 },
});
