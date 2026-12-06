import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteTest, saveTest } from '../src/data/repository';
import { formatValue, newId, parseOptionalFixed, type Test } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { DecimalsChoice, TestFields, type Decimals } from '../src/ui/TestFields';
import { useFormSave } from '../src/ui/useFormSave';

const rangeText = (value: number | null, decimals: number, sep: '.' | ','): string => (value === null ? '' : formatValue(value, decimals, sep));

/** A test: name, unit, optional range copied from your own report, and how many decimals your report shows. */
export default function TestForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records, person, sep } = useApp();
  const existing = id ? records.tests.find((t) => t.id === id) : undefined;
  const held = existing ? records.results.filter((r) => r.testId === existing.id).length : 0;
  const { error, setError, busy, save } = useFormSave();
  const [name, setName] = useState(existing?.name ?? '');
  const [unit, setUnit] = useState(existing?.unit ?? '');
  const [decimals, setDecimals] = useState<Decimals>(String(existing?.decimals ?? 1) as Decimals);
  const [low, setLow] = useState(existing ? rangeText(existing.low, existing.decimals, sep) : '');
  const [high, setHigh] = useState(existing ? rangeText(existing.high, existing.decimals, sep) : '');

  let created: string | null = null;
  const submit = () => void save(async () => {
    const places = Number(decimals);
    const next: Test = {
      id: existing?.id ?? newId('t'), personId: existing?.personId ?? person?.id ?? '', name, unit,
      low: parseOptionalFixed(low, places, sep), high: parseOptionalFixed(high, places, sep), decimals: places,
    };
    let relabel = false;
    if (existing && held > 0 && existing.unit !== next.unit.trim()) {
      relabel = await confirm('Relabel past results?', `Change the unit on ${held} saved ${held === 1 ? 'result' : 'results'} from "${existing.unit}" to "${next.unit.trim()}"? Choose Keep if they were typed in the old unit. Values are never converted.`, 'Relabel', false, 'Keep as typed');
    }
    await saveTest(next, relabel);
    created = existing ? null : next.id;
  }, { then: () => (created ? router.replace(`/result-form?testId=${created}`) : router.back()) });

  const remove = async () => {
    if (!existing) return;
    const message = `${existing.name} and its ${held} ${held === 1 ? 'result' : 'results'} will be removed from this device. A backup file is not affected.`;
    if (!(await confirm('Delete this test?', message, 'Delete'))) return;
    await save(async () => { await deleteTest(existing.id); }, { then: () => router.dismissTo('/') });
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the test" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <TestFields name={name} onName={setName} unit={unit} onUnit={setUnit} showStarters={!existing} autoFocus={!existing} />
      <DecimalsChoice value={decimals} onChange={setDecimals} locked={held > 0} />
      <Field label="Low, from your report" icon="chevronDown" value={low} onChangeText={setLow} keyboardType="decimal-pad" maxLength={12} placeholder="Optional" />
      <Field label="High, from your report" icon="chevronUp" value={high} onChangeText={setHigh} keyboardType="decimal-pad" maxLength={12} placeholder="Optional" help="Copy the range printed on your report. LabTrend sets none." />
      {existing ? <Button kind="danger" icon="delete" label="Delete test" accessibilityLabel="Delete this test and its results" onPress={() => void remove()} /> : <Body muted>You can add results next.</Body>}
    </Screen>
  );
}
