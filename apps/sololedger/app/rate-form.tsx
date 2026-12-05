import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { saveRate } from '../src/data/repository';
import { formatRatePercent, newId, parseRateForm } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Adds or edits a named rate. The percent may be 0 and never more than 100. */
export default function RateForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, sep } = useApp();
  const existing = id ? records.rates.find((r) => r.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');
  const [percent, setPercent] = useState(existing ? formatRatePercent(existing.bps, sep) : '');

  if (id && !existing) return <Screen><Body>This rate is no longer in your records.</Body></Screen>;

  const submit = () => void save(async () => {
    await saveRate(parseRateForm({ name, percent }, existing?.id ?? newId('r'), sep, records.rates));
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the rate" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Name" icon="tag" value={name} onChangeText={setName} maxLength={40} placeholder="Standard" autoFocus={!existing} />
      <Field label="Percent" icon="number" value={percent} onChangeText={setPercent} keyboardType="decimal-pad" maxLength={6} placeholder="20" help="You set this. Up to two decimals, 0 to 100." />
    </Screen>
  );
}
