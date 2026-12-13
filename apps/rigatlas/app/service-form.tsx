import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteEntry, saveEntry } from '../src/data/repository';
import { meterHint, suggestedReading } from '../src/domain/meter-hint';
import {
  checkMeterOrder, dateKey, describeMeterConflict, formatMoney, formatWhole, HOUR_METER_LABELS, makeEntry, MAX_HOURS,
  MAX_ODOMETER, meterObservations, newId, parseMoney, parseWhole, PERFORMER_LABELS, PERFORMERS, type Performer, type ServiceEntry,
} from '../src/domain/rig';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

function confirmBackwards(messages: readonly string[]): Promise<boolean> {
  return new Promise((resolve) => Alert.alert(
    'Meter reading out of order',
    `${messages.join('\n\n')}\n\nSave anyway only if a gauge was replaced or the earlier entry was wrong.`,
    [{ text: 'Go back and fix', style: 'cancel', onPress: () => resolve(false) }, { text: 'Save anyway', style: 'destructive', onPress: () => resolve(true) }],
    { cancelable: true, onDismiss: () => resolve(false) },
  ));
}

export default function ServiceForm() {
  const params = useLocalSearchParams<{ componentId?: string; id?: string }>();
  const { rig: selectedRig, rigs, components, entries, readings, refresh } = useRecords();
  const existing = params.id ? entries.find((e) => e.id === params.id) : undefined;
  const fixedComponentId = existing?.componentId ?? params.componentId;
  const choices = selectedRig ? components.filter((c) => c.rigId === selectedRig.id) : [];

  const [componentId, setComponentId] = useState<string | null>(fixedComponentId ?? choices[0]?.id ?? null);
  const component = components.find((c) => c.id === componentId);
  const rig = component ? rigs.find((r) => r.id === component.rigId) : undefined;

  const [date, setDate] = useState<string | null>(existing?.date ?? dateKey(new Date()));
  const [performer, setPerformer] = useState<Performer>(existing?.performer ?? 'diy');
  const [shop, setShop] = useState(existing?.shop ?? '');
  const [odometer, setOdometer] = useState(formatWhole(existing?.odometer ?? null));
  const [hours, setHours] = useState(formatWhole(existing?.hours ?? null));
  const [cost, setCost] = useState(existing ? formatMoney(existing.costMinor) : '');
  const [manualRef, setManualRef] = useState(existing?.manualRef ?? component?.manualRef ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!component || !rig) {
    return (
      <Screen>
        <Body>{choices.length === 0 && !fixedComponentId ? 'Add a component first, then log services against it.' : 'This component is no longer in your records.'}</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const odometerObs = meterObservations(rig.id, 'odometer', readings, components, entries);
  const hourObs = meterObservations(rig.id, component.hourMeter, readings, components, entries);
  const odometerHint = meterHint({ text: odometer, date, observations: odometerObs, meter: 'odometer', unit: rig.distanceUnit, excludeId: existing?.id });
  const hoursHint = meterHint({ text: hours, date, observations: hourObs, meter: component.hourMeter, unit: rig.distanceUnit, excludeId: existing?.id });
  const odometerSuggestion = odometer.trim() === '' ? suggestedReading(odometerObs, date, existing?.id) : null;
  const hoursSuggestion = hours.trim() === '' ? suggestedReading(hourObs, date, existing?.id) : null;

  const conflicts = (entry: ServiceEntry): string[] => {
    const out: string[] = [];
    if (entry.odometer !== null) {
      const obs = meterObservations(rig.id, 'odometer', readings, components, entries);
      const msg = describeMeterConflict(checkMeterOrder({ date: entry.date, value: entry.odometer }, obs, entry.id), 'odometer', rig.distanceUnit);
      if (msg) out.push(msg);
    }
    if (entry.hours !== null) {
      const obs = meterObservations(rig.id, component.hourMeter, readings, components, entries);
      const msg = describeMeterConflict(checkMeterOrder({ date: entry.date, value: entry.hours }, obs, entry.id), component.hourMeter, rig.distanceUnit);
      if (msg) out.push(msg);
    }
    return out;
  };

  const save = async () => {
    setError(null);
    if (!date) { setError('Choose the date the work was done.'); return; }
    try {
      setSaving(true);
      const entry = makeEntry({
        id: existing?.id ?? newId('svc'), componentId: component.id, date,
        odometer: parseWhole(odometer, 'Odometer', MAX_ODOMETER), hours: parseWhole(hours, 'Hour meter', MAX_HOURS),
        performer, shop: performer === 'shop' ? shop : '', costMinor: parseMoney(cost), manualRef, note,
      });
      const problems = conflicts(entry);
      if (problems.length && !(await confirmBackwards(problems))) return;
      await saveEntry(entry);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This service could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete this service?', `The ${component.name} service on ${existing.date} will be removed. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteEntry(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This service could not be deleted.');
          }
        },
      },
    ]);
  };

  const componentLabels = Object.fromEntries(choices.map((c) => [c.id, c.name])) as Record<string, string>;

  return (
    <Screen footer={<Button icon="save" label={existing ? 'Save' : 'Log service'} accessibilityLabel={existing ? 'Save changes' : undefined} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {fixedComponentId ? <Body muted>{`${rig.name} · ${component.name}`}</Body> : (
        <Choice label="Component" options={choices.map((c) => c.id)} labels={componentLabels} value={component.id}
          onChange={(cid) => { setComponentId(cid); setManualRef(components.find((c) => c.id === cid)?.manualRef ?? ''); }} />
      )}
      <DateField label="Date of service" value={date} onChange={setDate} />
      <Choice label="Done by" options={PERFORMERS} labels={PERFORMER_LABELS} value={performer} onChange={setPerformer} />
      {performer === 'shop' ? <Field label="Shop" value={shop} onChangeText={setShop} placeholder="Optional, e.g. Mesa RV Service" maxLength={60} /> : null}
      <Field label={`Odometer at service (${rig.distanceUnit})`} value={odometer} onChangeText={setOdometer} keyboardType="number-pad" placeholder="Optional, e.g. 42,180" maxLength={11}
        error={odometerHint?.tone === 'warn' ? odometerHint.text : null}
        help={odometerHint?.tone === 'warn' ? undefined : odometerHint?.text} />
      {odometerSuggestion !== null ? (
        <Button kind="quiet" icon="gauge" label={`Use ${formatWhole(odometerSuggestion)}`}
          accessibilityLabel={`Use current odometer, ${formatWhole(odometerSuggestion)} ${rig.distanceUnit === 'mi' ? 'miles' : 'kilometres'}`}
          onPress={() => setOdometer(formatWhole(odometerSuggestion))} />
      ) : null}
      <Field label={`${HOUR_METER_LABELS[component.hourMeter]} at service`} value={hours} onChangeText={setHours} keyboardType="number-pad" placeholder="Optional, whole hours" maxLength={9}
        error={hoursHint?.tone === 'warn' ? hoursHint.text : null}
        help={hoursHint?.tone === 'warn' ? undefined : (hoursHint?.text ?? 'Counts toward distance and hour intervals.')} />
      {hoursSuggestion !== null ? (
        <Button kind="quiet" icon="gauge" label={`Use ${formatWhole(hoursSuggestion)}`}
          accessibilityLabel={`Use current ${HOUR_METER_LABELS[component.hourMeter].toLowerCase()}, ${formatWhole(hoursSuggestion)} hours`}
          onPress={() => setHours(formatWhole(hoursSuggestion))} />
      ) : null}
      <Field label="Cost" value={cost} onChangeText={setCost} placeholder="Optional, e.g. 189.95" keyboardType="decimal-pad" help="Your own currency, exact to the cent." maxLength={14} />
      <Field label="Manual or page reference" value={manualRef} onChangeText={setManualRef} placeholder="e.g. Chassis manual p. 7-3" maxLength={120} />
      <Field label="Note" value={note} onChangeText={setNote} placeholder="Parts, filters, findings, invoice number…" multiline maxLength={500} />
      {existing ? <Button kind="danger" icon="delete" label="Delete service" accessibilityLabel="Delete this service" onPress={remove} /> : null}
    </Screen>
  );
}
