import { StyleSheet, View } from 'react-native';
import { COMMON_UNITS, STARTER_TEST_NAMES } from '../domain/index.ts';
import { Choice, Chip, Field } from './fields';
import { space } from './theme';

/** Test name with editable starter names (no ranges) and a unit with quick picks. Everything stays free text. */
export function TestFields({ name, onName, unit, onUnit, showStarters, autoFocus }: {
  name: string; onName: (v: string) => void; unit: string; onUnit: (v: string) => void; showStarters: boolean; autoFocus?: boolean;
}) {
  return (
    <View>
      <Field label="Test name" icon="tag" value={name} onChangeText={onName} maxLength={40} autoFocus={autoFocus} placeholder="HbA1c" help="Type it as it appears on your report." />
      {showStarters ? (
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Starter names">
          {STARTER_TEST_NAMES.map((n) => <Chip key={n} label={n} on={name === n} onPress={() => onName(n)} />)}
        </View>
      ) : null}
      <Field label="Unit" icon="number" value={unit} onChangeText={onUnit} maxLength={20} autoCapitalize="none" autoCorrect={false} placeholder="%" help="Type the unit on your report. Nothing is converted." />
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Common units">
        {COMMON_UNITS.map((u) => <Chip key={u} label={u} on={unit === u} onPress={() => onUnit(u)} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l } });

export const DECIMALS = ['0', '1', '2', '3'] as const;
export type Decimals = (typeof DECIMALS)[number];
const DECIMAL_LABELS: Readonly<Record<Decimals, string>> = { '0': '0', '1': '1', '2': '2', '3': '3' };

export function DecimalsChoice({ value, onChange, locked }: { value: Decimals; onChange: (v: Decimals) => void; locked: boolean }) {
  return (
    <Choice
      label="Decimals" options={DECIMALS} labels={DECIMAL_LABELS} value={value} onChange={locked ? () => undefined : onChange}
      help={locked ? 'Locked while the test has results.' : 'How many your report shows. Values are never rounded.'}
    />
  );
}
