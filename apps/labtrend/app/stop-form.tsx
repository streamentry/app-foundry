import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { stopMedicationRecord } from '../src/data/repository';
import { t } from '../src/i18n';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, EmptyState, Screen } from '../src/ui/components';
import { DateField } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Stops an active medication on a date. The end date becomes a marker on the chart. */
export default function StopForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { medications, today } = useApp();
  const med = medications.find((m) => m.id === id);
  const { error, setError, busy, save } = useFormSave();
  const [date, setDate] = useState(today);
  if (!med) return <Screen><EmptyState icon="medical" title={t.medicationNotFound} /></Screen>;
  return (
    <Screen footer={<Button icon="stop" label={t.stop} accessibilityLabel={t.stopOnDateSpoken} onPress={() => void save(() => stopMedicationRecord(med.id, date))} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{med.name}</Body>
      <DateField label={t.lastDay} value={date} onChange={(v) => v && setDate(v)} />
    </Screen>
  );
}
