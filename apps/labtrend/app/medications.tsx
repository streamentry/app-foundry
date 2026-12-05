import { router } from 'expo-router';
import { sortedMedications } from '../src/domain/index.ts';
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
        <EmptyState icon="medical" title="No medications yet">
          <Body muted>Dated changes appear as markers on the chart.</Body>
          <Button icon="add" label="Add medication" accessibilityLabel="Add a medication" onPress={add} />
        </EmptyState>
      </Screen>
    );
  }
  return (
    <Screen footer={<Button icon="add" label="Add medication" accessibilityLabel="Add a medication" onPress={add} />}>
      {sortedMedications(medications, today).map((m) => (
        <MedicationRow key={m.id} medication={m} today={today} sep={sep} onPress={() => router.push(`/medication/${m.id}`)} />
      ))}
    </Screen>
  );
}
