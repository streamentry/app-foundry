import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deletePlane, savePlane } from '../src/data/repository';
import { makePlane, nextPosition, newId, MAX_RISE } from '../src/domain/model';
import { formatFactor, pitchLabel, slopedAreaCs } from '../src/domain/roof';
import { formatCenti, lengthDraft, parseLengthDraft, type LengthDraft } from '../src/domain/units';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Field, Screen, SectionLabel } from '../src/ui/components';
import { hapticSelection, hapticSuccess } from '../src/ui/haptics';
import { LengthField } from '../src/ui/LengthField';
import { PlaneAudit, PitchGlyph } from '../src/ui/takeoff';
import { MIN_TARGET, RADIUS, space, usePitchTheme } from '../src/ui/theme';
import { deviceDecimalSeparator } from '../src/domain/decimalInput';
const DEC = deviceDecimalSeparator();

const QUICK_RISES: readonly number[] = [0, 3, 4, 5, 6, 7, 8, 9, 10, 12];

function tryLength(units: 'imperial' | 'metric', draft: LengthDraft, label: string): { value: number | null; error: string | null } {
  try {
    return { value: parseLengthDraft(units, 'plane', draft, label, DEC), error: null };
  } catch (e: unknown) {
    return { value: null, error: e instanceof Error ? e.message : 'Not a valid length' };
  }
}

function tryRise(text: string): { value: number | null; error: string | null } {
  if (!text.trim()) return { value: null, error: null };
  if (!/^\d{1,2}$/.test(text.trim()) || Number(text) > MAX_RISE) return { value: null, error: 'Enter a rise of 0 to 24 (0 is flat)' };
  return { value: Number(text.trim()), error: null };
}

export default function PlaneForm() {
  const { p } = usePitchTheme();
  const { jobId, id } = useLocalSearchParams<{ jobId: string; id?: string }>();
  const { jobs, planes, refresh } = useRecords();
  const job = jobs.find((j) => j.id === jobId);
  const existing = id ? planes.find((x) => x.id === id) : undefined;
  const siblings = planes.filter((x) => x.jobId === jobId);
  const units = job?.units ?? 'imperial';

  const [name, setName] = useState(existing?.name ?? `Plane ${siblings.length + 1}`);
  const [length, setLength] = useState<LengthDraft>(lengthDraft(units, 'plane', existing?.lengthT ?? null, DEC));
  const [width, setWidth] = useState<LengthDraft>(lengthDraft(units, 'plane', existing?.widthT ?? null, DEC));
  const [rise, setRise] = useState(existing ? String(existing.rise) : '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const l = tryLength(units, length, 'Length');
  const w = tryLength(units, width, 'Width');
  const r = tryRise(rise);
  const live = useMemo(() => (l.value && w.value && r.value !== null
    ? { lengthT: l.value, widthT: w.value, rise: r.value } : null), [l.value, w.value, r.value]);

  const save = async () => {
    setError(null);
    if (!job) { setError('This job is no longer here.'); return; }
    try {
      setSaving(true);
      if (l.error || w.error || r.error) throw new RangeError(l.error ?? w.error ?? r.error ?? 'Check the measurements');
      if (!live) throw new RangeError('Enter a length, a width and a pitch');
      await savePlane(makePlane({
        id: existing?.id ?? newId('pl'), jobId: job.id, name, ...live, position: existing?.position ?? nextPosition(siblings),
      }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This plane could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(`Delete ${existing.name}?`, 'This removes the plane from the job and the totals. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deletePlane(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This plane could not be deleted.');
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add plane'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Plane name" value={name} onChangeText={setName} placeholder="Front slope, garage, dormer" maxLength={80} autoFocus={!existing} />
      <LengthField label="Footprint length" units={units} mode="plane" value={length} onChange={setLength} error={l.error}
        help="Measured flat, as seen from above, not along the slope." />
      <LengthField label="Footprint width" units={units} mode="plane" value={width} onChange={setWidth} error={w.error}
        help="The run from eave to ridge, as seen from above." />

      <SectionLabel>Pitch</SectionLabel>
      <Field label="Rise in 12" value={rise} onChangeText={setRise} keyboardType="number-pad" maxLength={2} error={r.error}
        placeholder="e.g. 6" help="Inches of rise for every 12 inches of run. Enter 0 for a flat plane." />
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Common pitches">
        {QUICK_RISES.map((q) => {
          const on = rise.trim() === String(q);
          return (
            <Pressable key={q} accessibilityRole="radio" accessibilityLabel={q === 0 ? 'Flat' : `${q} in 12`} accessibilityState={{ checked: on }}
              onPress={() => { if (!on) hapticSelection(); setRise(String(q)); }}
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel }]}>
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{q === 0 ? 'Flat' : String(q)}</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionLabel>Check the numbers</SectionLabel>
      {live ? (
        <View style={[styles.preview, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <PitchGlyph rise={live.rise} />
          <View style={{ flex: 1 }}>
            <Body>{`Pitch ${pitchLabel(live.rise)}, slope factor ${formatFactor(live.rise)}`}</Body>
            <Body>{`Sloped area ${formatCenti(slopedAreaCs(live))} sq ft`}</Body>
            <PlaneAudit plane={live} job={{ units }} />
          </View>
        </View>
      ) : <Body muted>Enter a length, a width and a pitch to see the sloped area and its working.</Body>}
      {existing ? <Button kind="danger" label="Delete plane" onPress={remove} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l },
  chip: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: RADIUS },
  chipText: { fontSize: 15, fontWeight: '600' },
  preview: { flexDirection: 'row', gap: space.m, borderWidth: 1, borderRadius: RADIUS, padding: space.m, marginBottom: space.l },
});
