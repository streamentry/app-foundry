import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteJob, saveJob } from '../src/data/repository';
import { dateKey } from '../src/domain/dates';
import { makeJob, newId, type Job } from '../src/domain/model';
import { UNIT_LABELS, UNIT_SYSTEMS, bundlesBox, formatPercent, parseBundlesPerSquare, parsePercent, percentBox, type UnitSystem } from '../src/domain/units';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, Screen, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { deviceDecimalSeparator } from '../src/domain/decimalInput';
const DEC = deviceDecimalSeparator();

function toInt(text: string, label: string): number {
  if (!/^\d{1,3}$/.test(text.trim())) throw new RangeError(`${label}: enter a whole number of days`);
  return Number(text.trim());
}

export default function JobForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { jobs, planes, lines, settings, refresh } = useRecords();
  const existing = id ? jobs.find((j) => j.id === id) : undefined;

  const [client, setClient] = useState(existing?.client ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [date, setDate] = useState(existing?.date ?? dateKey(new Date()));
  const [units, setUnits] = useState<UnitSystem>(existing?.units ?? settings.units);
  const [waste, setWaste] = useState(percentBox(existing?.wasteBp ?? settings.wasteBp, DEC));
  const [bundles, setBundles] = useState(bundlesBox(existing?.bundlesTenths ?? settings.bundlesTenths, DEC));
  const [tax, setTax] = useState(percentBox(existing?.taxBp ?? settings.taxBp, DEC));
  const [valid, setValid] = useState(String(existing?.validDays ?? settings.validDays));
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      const job: Job = makeJob({
        id: existing?.id ?? newId('job'), client, address, date, units,
        wasteBp: parsePercent(waste, 'Waste', 5000, DEC) ?? settings.wasteBp,
        bundlesTenths: parseBundlesPerSquare(bundles, DEC) ?? settings.bundlesTenths,
        taxBp: parsePercent(tax, 'Tax', undefined, DEC) ?? 0,
        validDays: toInt(valid, 'Validity'),
        notes,
        eavesT: existing?.eavesT ?? 0, rakesT: existing?.rakesT ?? 0, ridgesT: existing?.ridgesT ?? 0,
        hipsT: existing?.hipsT ?? 0, valleysT: existing?.valleysT ?? 0,
      });
      await saveJob(job);
      hapticSuccess();
      await refresh();
      if (existing) router.back();
      else router.replace({ pathname: '/job/[id]', params: { id: job.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This job could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const p = planes.filter((x) => x.jobId === existing.id).length;
    const l = lines.filter((x) => x.jobId === existing.id).length;
    Alert.alert(
      `Delete ${existing.client}?`,
      `This also deletes ${p} plane${p === 1 ? '' : 's'} and ${l} estimate line${l === 1 ? '' : 's'}. This cannot be undone. Export or back up first if you may need them.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteJob(existing.id);
              await refresh();
              router.dismissTo('/');
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This job could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Create job'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Client" value={client} onChangeText={setClient} placeholder="Name on the estimate" maxLength={80} autoFocus={!existing} />
      <Field label="Address (optional)" value={address} onChangeText={setAddress} placeholder="Job site" maxLength={500} multiline />
      <DateField label="Job date" value={date} onChange={setDate} />
      <Choice label="Measurement units" options={UNIT_SYSTEMS} value={units} onChange={setUnits} labels={UNIT_LABELS}
        help="Changes how lengths are entered and shown. Saved lengths are kept exactly." />

      <SectionLabel>Waste, bundles and tax</SectionLabel>
      <Field label="Waste (%)" value={waste} onChangeText={setWaste} keyboardType="decimal-pad" maxLength={6}
        help={`Added to the sloped area for squares with waste. Your default is ${formatPercent(settings.wasteBp)}.`} />
      <Field label="Bundles per square" value={bundles} onChangeText={setBundles} keyboardType="decimal-pad" maxLength={4}
        help="Many shingles come three bundles to a square. Use the number on your product." />
      <Field label="Tax (%)" value={tax} onChangeText={setTax} keyboardType="decimal-pad" maxLength={6}
        help="Applied to the estimate subtotal. Leave 0 if you add none." />
      <Field label="Estimate valid for (days)" value={valid} onChangeText={setValid} keyboardType="number-pad" maxLength={3} />
      <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Shown on the estimate PDF" multiline maxLength={500} />

      {existing ? (
        <>
          <Body muted>Waste, bundles and tax changes recalculate this job straight away.</Body>
          <Button kind="danger" label="Delete job" onPress={remove} />
        </>
      ) : null}
    </Screen>
  );
}
