import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteComponent, saveComponent } from '../src/data/repository';
import {
  COMPONENT_KINDS, COMPONENT_LABELS, formatWhole, HOUR_METER_LABELS, HOUR_METERS, makeComponent, MAX_INTERVAL_DISTANCE,
  MAX_INTERVAL_HOURS, MAX_INTERVAL_MONTHS, newId, parseWhole, UNIT_LABELS, type ComponentKind, type HourMeter,
} from '../src/domain/rig';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

const INTERVAL_HELP = 'Use the interval from your owner\'s manual, the equipment maker or your shop. RigAtlas does not suggest or check intervals.';

export default function ComponentForm() {
  const { id, rigId } = useLocalSearchParams<{ id?: string; rigId?: string }>();
  const { rigs, components, entries, refresh } = useRecords();
  const existing = id ? components.find((c) => c.id === id) : undefined;
  const rig = rigs.find((r) => r.id === (existing?.rigId ?? rigId));

  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<ComponentKind>(existing?.kind ?? 'generator');
  const [months, setMonths] = useState(existing?.intervalMonths ? String(existing.intervalMonths) : '');
  const [distance, setDistance] = useState(formatWhole(existing?.intervalDistance ?? null));
  const [hours, setHours] = useState(formatWhole(existing?.intervalHours ?? null));
  const [hourMeter, setHourMeter] = useState<HourMeter>(existing?.hourMeter ?? 'generator');
  const [manualRef, setManualRef] = useState(existing?.manualRef ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!rig) {
    return (
      <Screen>
        <Body>This rig is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const pickKind = (k: ComponentKind) => {
    setKind(k);
    if (!existing && !name.trim()) setName(k === 'other' ? '' : COMPONENT_LABELS[k]);
    if (!existing) setHourMeter(k === 'generator' ? 'generator' : k === 'chassisOil' ? 'engine' : hourMeter);
  };

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      const component = makeComponent({
        id: existing?.id ?? newId('cmp'),
        rigId: rig.id,
        name: name.trim() || COMPONENT_LABELS[kind],
        kind,
        intervalMonths: parseWhole(months, 'Months', MAX_INTERVAL_MONTHS),
        intervalDistance: parseWhole(distance, 'Distance interval', MAX_INTERVAL_DISTANCE),
        intervalHours: parseWhole(hours, 'Hours interval', MAX_INTERVAL_HOURS),
        hourMeter,
        manualRef,
        notes,
      });
      await saveComponent(component);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This component could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const count = entries.filter((e) => e.componentId === existing.id).length;
    Alert.alert(
      `Delete ${existing.name}?`,
      count ? `This also deletes ${count} service log${count === 1 ? '' : 's'}. This cannot be undone.` : 'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteComponent(existing.id);
              await refresh();
              router.dismissTo('/');
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This component could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button icon="save" label={existing ? 'Save' : 'Add component'} accessibilityLabel={existing ? 'Save changes' : undefined} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{rig.name}</Body>
      <Choice label="Component type" options={COMPONENT_KINDS} labels={COMPONENT_LABELS} value={kind} onChange={pickKind} />
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Onboard 4 kW generator" maxLength={60} returnKeyType="done" />
      <Body>Service every… (whichever comes first)</Body>
      <Field label="Months" value={months} onChangeText={(t) => setMonths(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="Optional" maxLength={3} />
      <Field label={`${UNIT_LABELS[rig.distanceUnit]}`} value={distance} onChangeText={setDistance} keyboardType="number-pad" placeholder="Optional, e.g. 5,000" maxLength={9} />
      <Field label="Hours" value={hours} onChangeText={setHours} keyboardType="number-pad" placeholder="Optional, e.g. 150" maxLength={7} help={INTERVAL_HELP} />
      <Choice label="Hours are counted on" options={HOUR_METERS} labels={HOUR_METER_LABELS} value={hourMeter} onChange={setHourMeter} />
      <Field label="Where this schedule comes from" value={manualRef} onChangeText={setManualRef} placeholder="e.g. Generator owner's manual p. 42" maxLength={120}
        help="Your own reference. RigAtlas does not check manuals." />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Part numbers, filter sizes, torque specs from your manual…" multiline maxLength={500} />
      {existing ? <Button kind="danger" icon="delete" label="Delete component" accessibilityLabel="Delete component and its history" onPress={remove} /> : null}
    </Screen>
  );
}
