import { router } from 'expo-router';
import { sortedMedications } from '../src/domain/index.ts';
import { t } from '../src/i18n';
import { useApp } from '../src/state/AppState';
import { Body, Button, EmptyState, Screen } from '../src/ui/components';
import { MedicationRow } from '../src/ui/MedicationRow';

/** Medications for the shown person. Each start, dose change and stop becomes a dashed marker on the chart. */
export default function Medications() {
  const { medications, today, sep } = useApp();
  const add = () => router.push('/medication-form');
  if (medications.length === 0) {
    return (
      <Screen>
        <EmptyState icon="medical" title={t.noMedicationsYet}>
          <Body muted>{t.markersHint}</Body>
          <Button icon="add" label={t.addMedication} accessibilityLabel={t.addMedicationSpoken} onPress={add} />
        </EmptyState>
      </Screen>
    );
  }
  return (
    <Screen footer={<Button icon="add" label={t.addMedication} accessibilityLabel={t.addMedicationSpoken} onPress={add} />}>
      {sortedMedications(medications, today).map((m) => (
        <MedicationRow key={m.id} medication={m} today={today} sep={sep} onPress={() => router.push(`/medication/${m.id}`)} />
      ))}
    </Screen>
  );
}
