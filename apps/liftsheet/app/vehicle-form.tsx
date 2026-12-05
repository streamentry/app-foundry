import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { createInspectionRecord, saveVehicle } from '../src/data/repository';
import {
  deviceDecimalSeparator, formatRatePercent, localizeNumberText, parseVehicleFields, vinWarning, type Inspection, type VehicleFields,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { DateField, Field, FieldWarning } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';

const SEP = deviceDecimalSeparator();

function initial(i: Inspection | undefined, today: string): VehicleFields {
  return {
    customerName: i?.customerName ?? '', phone: i?.phone ?? '', year: i?.year === null || !i ? '' : String(i.year), make: i?.make ?? '', model: i?.model ?? '',
    plate: i?.plate ?? '', vin: i?.vin ?? '', odometer: i?.odometer === null || !i ? '' : String(i.odometer), notes: i?.notes ?? '',
    inspectedOn: i?.inspectedOn ?? today, taxPercent: i && i.taxBps > 0 ? formatRatePercent(i.taxBps, SEP) : '',
  };
}

function VehicleInputs({ f, set, unit }: { f: VehicleFields; set: (patch: Partial<VehicleFields>) => void; unit: string }) {
  const warning = vinWarning(f.vin);
  return (
    <>
      <Field label="Customer name" icon="person" value={f.customerName} onChangeText={(customerName) => set({ customerName })} placeholder="Optional" maxLength={80} autoComplete="name" />
      <Field label="Phone" icon="call" value={f.phone} onChangeText={(phone) => set({ phone })} placeholder="Optional" keyboardType="phone-pad" maxLength={40} autoComplete="tel" />
      <Field label="Year" value={f.year} onChangeText={(year) => set({ year })} keyboardType="number-pad" placeholder="e.g. 2019" maxLength={4} />
      <Field label="Make" icon="travel" value={f.make} onChangeText={(make) => set({ make })} placeholder="e.g. Honda" maxLength={80} autoCapitalize="words" />
      <Field label="Model" value={f.model} onChangeText={(model) => set({ model })} placeholder="e.g. Civic" maxLength={80} autoCapitalize="words" />
      <Field label="Plate" icon="tag" value={f.plate} onChangeText={(plate) => set({ plate })} placeholder="Optional" maxLength={20} autoCapitalize="characters" autoCorrect={false} />
      <Field label="VIN" icon="number" value={f.vin} onChangeText={(vin) => set({ vin })} placeholder="Optional" maxLength={20} autoCapitalize="characters" autoCorrect={false} />
      {warning ? <FieldWarning text={warning} /> : null}
      <Field label={`Odometer (${unit})`} icon="gauge" value={f.odometer} onChangeText={(odometer) => set({ odometer })} keyboardType="number-pad" placeholder="Whole number" maxLength={7} />
      <DateField label="Inspected on" value={f.inspectedOn} onChange={(inspectedOn) => set({ inspectedOn })} />
      <Field label="Tax rate (%)" icon="receipt" value={f.taxPercent} onChangeText={(taxPercent) => set({ taxPercent })} keyboardType="decimal-pad"
        placeholder={localizeNumberText('Off. Your rate, e.g. 8.25', SEP)} maxLength={6} />
      <Field label="Notes" icon="note" value={f.notes} onChangeText={(notes) => set({ notes })} placeholder="Optional" multiline maxLength={1000} />
    </>
  );
}

export default function VehicleForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { inspections, settings, today, refresh } = useRecords();
  const existing = id ? inspections.find((i) => i.id === id) : undefined;
  const [form, setForm] = useState<VehicleFields>(() => initial(existing, today));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<VehicleFields>) => setForm((prev) => ({ ...prev, ...patch }));

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const fields = parseVehicleFields(form, SEP);
      if (existing) {
        await saveVehicle(existing.id, fields);
        hapticSuccess();
        await refresh();
        router.back();
        return;
      }
      const created = await createInspectionRecord(fields, settings, today);
      hapticSuccess();
      await refresh();
      router.replace({ pathname: '/inspection/[id]', params: { id: created.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button icon="save" label={existing ? 'Save' : 'Start inspection'} accessibilityLabel={existing ? 'Save the vehicle details' : 'Save and start the inspection'} disabled={busy} onPress={() => void save()} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <VehicleInputs f={form} set={set} unit={existing?.odometerUnit ?? settings.odometerUnit} />
    </Screen>
  );
}
