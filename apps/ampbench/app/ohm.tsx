import { useMemo, useState } from 'react';
import { deviceDecimalSeparator, solveOhm, type OhmInput } from '../src/domain/index.ts';
import { Body, Field, Screen } from '../src/ui/components';
import { ResultPanel, SavedNotice, SaveButton } from '../src/ui/ResultPanel';

const DECIMAL_SEP = deviceDecimalSeparator();
const EMPTY: OhmInput = { v: '', i: '', r: '', p: '' };

export default function OhmScreen() {
  const [form, setForm] = useState<OhmInput>(EMPTY);
  const result = useMemo(() => solveOhm(form, DECIMAL_SEP), [form]);
  const errors = result.status === 'invalid' ? result.fieldErrors : {};
  const set = (key: keyof OhmInput) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <Screen footer={<SaveButton result={result} />}>
      <SavedNotice />
      <Body muted>Enter any two values. Leave the other two empty and they are worked out, with the formula shown.</Body>
      <Field label="Voltage" unit="V" value={form.v} onChangeText={set('v')} error={errors.v} keyboardType="decimal-pad" placeholder="e.g. 120" maxLength={14} />
      <Field label="Current" unit="A" value={form.i} onChangeText={set('i')} error={errors.i} keyboardType="decimal-pad" placeholder="e.g. 10" maxLength={14} />
      <Field label="Resistance" unit="Ω" value={form.r} onChangeText={set('r')} error={errors.r} keyboardType="decimal-pad" placeholder="e.g. 12" maxLength={14} />
      <Field label="Power" unit="W" value={form.p} onChangeText={set('p')} error={errors.p} keyboardType="decimal-pad" placeholder="e.g. 1200" maxLength={14} />
      <ResultPanel result={result} />
    </Screen>
  );
}
