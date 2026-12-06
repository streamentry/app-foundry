import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { addDose } from '../src/data/repository';
import { medicationState, newId, parseFlexible, toEditText } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, EmptyState, Screen } from '../src/ui/components';
import { DateField, Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** A dated dose change. It becomes a marker on the chart. A stopped medication has to be resumed first. */
export default function DoseForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { medications, today, sep } = useApp();
  const med = medications.find((m) => m.id === id);
  const { error, setError, busy, save } = useFormSave();
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState('');
  if (!med) return <Screen><EmptyState icon="medical" title="Medication not found" /></Screen>;

  const stopped = medicationState(med, today) === 'stopped';
  const submit = () => void save(async () => {
    const parsed = parseFlexible(amount, sep);
    await addDose(med.id, { id: newId('d'), date, mantissa: parsed.mantissa, decimals: parsed.decimals }, today);
  });
  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the dose change" onPress={submit} disabled={busy || !amount.trim() || stopped} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{med.name}</Body>
      {stopped ? <Banner text="This medication is stopped. Resume it before changing the dose." /> : null}
      <DateField label="Date of change" value={date} onChange={(v) => v && setDate(v)} />
      <Field label={`New dose (${med.doseUnit})`} icon="number" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" maxLength={12} autoFocus placeholder={toEditText('12.5', sep)} />
    </Screen>
  );
}
