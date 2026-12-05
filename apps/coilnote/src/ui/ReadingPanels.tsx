import { StyleSheet, View } from 'react-native';
import { resultFor, type CalcResult } from '../domain/calc';
import type { ParsedReading, ReadingText } from '../domain/input';
import type { ReadingKey } from '../domain/model';
import { UNIT_LABEL, type TempUnit } from '../domain/units';
import { SidePanel } from './components';
import { NumberField } from './fields';
import { ResultReadout } from './ResultReadout';
import { space } from './theme';

interface Props {
  readonly text: ReadingText;
  readonly parsed: ParsedReading;
  readonly results: readonly CalcResult[];
  readonly unit: TempUnit;
  /** Two panels per row on wide screens; stacked on phones and at large text sizes. */
  readonly sideBySide: boolean;
  readonly onChange: (key: ReadingKey, value: string) => void;
}

/** The manifold on paper: low side (blue rule), high side (red rule) and the air side, each with its live result. */
export function ReadingPanels({ text, parsed, results, unit, sideBySide, onChange }: Props) {
  const u = UNIT_LABEL[unit];
  const field = (key: ReadingKey, label: string, help?: string) => (
    <NumberField label={label} value={text[key]} onChangeText={(v) => onChange(key, v)} error={parsed.errors[key]} unit={u} help={help} />
  );
  return (
    <>
      <View style={sideBySide ? styles.row : undefined}>
        <View style={sideBySide ? styles.half : undefined}>
          <SidePanel side="low" title="Low side">
            {field('suctionSat', 'Suction saturation temp', 'Read from your gauge')}
            {field('suctionLine', 'Suction line temp')}
            <ResultReadout result={resultFor(results, 'superheat')} unit={unit} />
          </SidePanel>
        </View>
        <View style={sideBySide ? styles.half : undefined}>
          <SidePanel side="high" title="High side">
            {field('liquidSat', 'Liquid saturation temp', 'Read from your gauge')}
            {field('liquidLine', 'Liquid line temp')}
            <ResultReadout result={resultFor(results, 'subcooling')} unit={unit} />
          </SidePanel>
        </View>
      </View>
      <SidePanel side="air" title="Air side">
        {field('returnAir', 'Return air temp')}
        {field('supplyAir', 'Supply air temp')}
        <ResultReadout result={resultFor(results, 'split')} unit={unit} />
      </SidePanel>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.l },
  half: { flex: 1 },
});
