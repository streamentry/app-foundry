import { useMemo, useState } from 'react';
import {
  deviceDecimalSeparator, K_DEFAULTS, K_UNIT, MATERIAL_LABELS, solveVDrop, SYSTEM_LABELS, toEditText, type LengthUnit, type Material, type SizeMode, type VDropInput, type VDropSystem,
} from '../src/domain/index.ts';
import { Body, Choice, Field, QuickPicks, Screen, SectionLabel } from '../src/ui/components';
import { ResultPanel, SavedNotice, SaveButton } from '../src/ui/ResultPanel';

const SYSTEMS: readonly VDropSystem[] = ['single', 'three'];
const MATERIALS: readonly Material[] = ['copper', 'aluminium'];
const MODES: readonly SizeMode[] = ['size', 'cm'];
const UNITS: readonly LengthUnit[] = ['ft', 'm'];
const MODE_LABELS: Readonly<Record<SizeMode, string>> = { size: 'AWG / kcmil size', cm: 'Circular mils' };
const UNIT_LABELS: Readonly<Record<LengthUnit, string>> = { ft: 'Feet', m: 'Metres' };
const SIZES = ['14', '12', '10', '8', '6', '4', '2', '1', '1/0', '2/0', '3/0', '4/0', '250', '500'] as const;

const DECIMAL_SEP = deviceDecimalSeparator();
const kText = (material: Material): string => toEditText(String(K_DEFAULTS[material]), DECIMAL_SEP);

const INITIAL: VDropInput = {
  system: 'single', material: 'copper', k: kText('copper'), sizeMode: 'size', size: '', cm: '',
  lengthUnit: 'ft', length: '', current: '', voltage: '', limit: '',
};

export default function VoltageDrop() {
  const [form, setForm] = useState<VDropInput>(INITIAL);
  const result = useMemo(() => solveVDrop(form, DECIMAL_SEP), [form]);
  const errors = result.status === 'invalid' ? result.fieldErrors : {};
  const update = (patch: Partial<VDropInput>) => setForm((f) => ({ ...f, ...patch }));
  const field = (key: keyof VDropInput) => (value: string) => update({ [key]: value });
  return (
    <Screen footer={<SaveButton result={result} />}>
      <SavedNotice />
      <Choice label="System" options={SYSTEMS} value={form.system} onChange={(system) => update({ system })} labels={SYSTEM_LABELS} />
      <Choice label="Conductor material" options={MATERIALS} value={form.material} labels={MATERIAL_LABELS}
        onChange={(material) => update({ material, k: kText(material) })} />
      <Field label="K constant" unit={K_UNIT} value={form.k} onChangeText={field('k')} error={errors.k} keyboardType="decimal-pad" maxLength={8}
        help="Resistivity near 75 °C. Starts at a common value for the material; edit it to match your reference." />

      <SectionLabel>Conductor</SectionLabel>
      <Choice label="Given as" options={MODES} value={form.sizeMode} onChange={(sizeMode) => update({ sizeMode })} labels={MODE_LABELS} />
      {form.sizeMode === 'size' ? (
        <>
          <Field label="Conductor size" value={form.size} onChangeText={field('size')} error={errors.size} autoCapitalize="none"
            placeholder="e.g. 2, 4/0 or 250" help="AWG number, 1/0 to 4/0, or kcmil." maxLength={14} />
          <QuickPicks label="Size" options={SIZES} onPick={(size) => update({ size })} />
        </>
      ) : (
        <Field label="Circular mils" unit="cmil" value={form.cm} onChangeText={field('cm')} error={errors.cm} keyboardType="decimal-pad" placeholder="e.g. 66360" maxLength={14} />
      )}

      <SectionLabel>Circuit</SectionLabel>
      <Choice label="Length unit" options={UNITS} value={form.lengthUnit} onChange={(lengthUnit) => update({ lengthUnit })} labels={UNIT_LABELS} />
      <Field label="One-way length" unit={form.lengthUnit} value={form.length} onChangeText={field('length')} error={errors.length} keyboardType="decimal-pad"
        placeholder="e.g. 200" help="Distance from source to load, one way. The formula doubles it for single-phase." maxLength={14} />
      <Field label="Load current" unit="A" value={form.current} onChangeText={field('current')} error={errors.current} keyboardType="decimal-pad" placeholder="e.g. 100" maxLength={14} />
      <Field label="Source voltage" unit="V" value={form.voltage} onChangeText={field('voltage')} error={errors.voltage} keyboardType="decimal-pad" placeholder="e.g. 240" maxLength={14} />
      <Field label="Your limit (optional)" unit="%" value={form.limit} onChangeText={field('limit')} error={errors.limit} keyboardType="decimal-pad"
        placeholder="e.g. 3" help="A percentage you choose. AmpBench has no built-in limit." maxLength={8} />

      <SectionLabel>Result</SectionLabel>
      <ResultPanel result={result} />
      {result.status === 'ok' ? <Body muted>Tap a result to see its exact value.</Body> : null}
    </Screen>
  );
}
