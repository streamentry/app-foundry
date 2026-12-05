import { Text } from 'react-native';
import type { TargetKey, TargetsText } from '../domain/input';
import { UNIT_LABEL, type TempUnit } from '../domain/units';
import { SectionLabel } from './components';
import { NumberField } from './fields';
import { fonts, space, useCoilTheme } from './theme';

interface Props {
  readonly text: TargetsText;
  readonly errors: Readonly<Partial<Record<TargetKey, string>>>;
  readonly unit: TempUnit;
  readonly onChange: (key: TargetKey, value: string) => void;
}

/** The six optional target fields. Leave a pair blank for NO TARGET SET. Values are differences, not temperatures. */
export function TargetFields({ text, errors, unit, onChange }: Props) {
  const { p } = useCoilTheme();
  const u = UNIT_LABEL[unit];
  const field = (key: TargetKey, label: string, help?: string) => (
    <NumberField label={label} value={text[key]} onChangeText={(v) => onChange(key, v)} error={errors[key]} unit={u} help={help} />
  );
  return (
    <>
      <SectionLabel>Targets</SectionLabel>
      <Text style={{ color: p.muted, fontFamily: fonts.body, fontSize: 15, lineHeight: 22, marginBottom: space.l }}>
        Enter the targets from the equipment manufacturer. CoilNote has no pressure-temperature data and does not suggest a
        target. Leave a pair blank and results show NO TARGET SET.
      </Text>
      {field('superheatTarget', 'Superheat target')}
      {field('superheatTol', 'Superheat tolerance (±)')}
      {field('subcoolingTarget', 'Subcooling target')}
      {field('subcoolingTol', 'Subcooling tolerance (±)')}
      {field('splitMin', 'Temperature split, minimum', 'Return air minus supply air')}
      {field('splitMax', 'Temperature split, maximum')}
    </>
  );
}
