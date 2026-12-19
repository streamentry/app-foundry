import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteTest, saveTest } from '../src/data/repository';
import { formatValue, newId, parseOptionalFixed, type Test } from '../src/domain/index.ts';
import { t } from '../src/i18n';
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
  const existing = id ? records.tests.find((x) => x.id === id) : undefined;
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
      relabel = await confirm(t.relabelTitle, t.relabelMessage(held, existing.unit, next.unit.trim()), t.relabel, false, t.keepAsTyped);
    }
    await saveTest(next, relabel);
    created = existing ? null : next.id;
  }, { then: () => (created ? router.replace(`/result-form?testId=${created}`) : router.back()) });

  const remove = async () => {
    if (!existing) return;
    const message = t.deleteTestMessage(existing.name, held);
    if (!(await confirm(t.deleteTestTitle, message, t.deleteAction))) return;
    await save(async () => { await deleteTest(existing.id); }, { then: () => router.dismissTo('/') });
  };

  return (
    <Screen footer={<Button icon="save" label={t.save} accessibilityLabel={t.saveTestSpoken} onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <TestFields name={name} onName={setName} unit={unit} onUnit={setUnit} showStarters={!existing} autoFocus={!existing} />
      <DecimalsChoice value={decimals} onChange={setDecimals} locked={held > 0} />
      <Field label={t.lowFromReport} icon="chevronDown" value={low} onChangeText={setLow} keyboardType="decimal-pad" maxLength={12} placeholder={t.optional} />
      <Field label={t.highFromReport} icon="chevronUp" value={high} onChangeText={setHigh} keyboardType="decimal-pad" maxLength={12} placeholder={t.optional} help={t.rangeHelp} />
      {existing ? <Button kind="danger" icon="delete" label={t.deleteTest} accessibilityLabel={t.deleteTestSpoken} onPress={() => void remove()} /> : <Body muted>{t.addResultsNext}</Body>}
    </Screen>
  );
}
