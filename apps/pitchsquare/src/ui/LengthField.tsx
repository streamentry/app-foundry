import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { LengthDraft, LengthMode } from '../domain/units';
import type { UnitSystem } from '../domain/units';
import { MIN_TARGET, RADIUS, space, tabular, usePitchTheme } from './theme';
import { deviceDecimalSeparator, withDecimalSep } from '../domain/decimalInput';
const DEC = deviceDecimalSeparator();

/** Length entry that matches the job's units: feet and inches, decimal feet, or metres. */
export function LengthField({ label, units, mode, value, onChange, error, help }: {
  label: string; units: UnitSystem; mode: LengthMode; value: LengthDraft; onChange: (v: LengthDraft) => void;
  error?: string | null; help?: string;
}) {
  const { p } = usePitchTheme();
  const box = [styles.input, tabular, { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.warn : p.rule }];
  const compound = units === 'imperial' && mode === 'plane';
  const unitA = units === 'metric' ? 'metres' : compound ? 'feet' : 'feet, decimals allowed';
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.row}>
        <View style={styles.cell}>
          <TextInput
            accessibilityLabel={`${label}, ${unitA}`}
            keyboardType={compound ? 'number-pad' : 'decimal-pad'}
            placeholder={compound ? '0' : withDecimalSep('0.00', DEC)}
            placeholderTextColor={p.muted}
            value={value.a}
            onChangeText={(a) => onChange({ ...value, a })}
            maxLength={9}
            style={box}
          />
          <Text style={[styles.unit, { color: p.muted }]}>{units === 'metric' ? 'm' : 'ft'}</Text>
        </View>
        {compound ? (
          <View style={styles.cell}>
            <TextInput
              accessibilityLabel={`${label}, inches`}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={p.muted}
              value={value.b}
              onChangeText={(b) => onChange({ ...value, b })}
              maxLength={5}
              style={box}
            />
            <Text style={[styles.unit, { color: p.muted }]}>in</Text>
          </View>
        ) : null}
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.warn }]}>{`Check this: ${error}`}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  row: { flexDirection: 'row', gap: space.m },
  cell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s },
  input: { flex: 1, minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: RADIUS, paddingHorizontal: space.m, fontSize: 17 },
  unit: { fontSize: 15, minWidth: 18 },
  help: { fontSize: 14, lineHeight: 20, marginTop: space.xs },
});
