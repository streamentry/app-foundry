import { StyleSheet, View } from 'react-native';
import { Chip, Field } from './fields';

/** The client code is the only identifier: recent codes as chips, or type a new one. */
export function ClientCodePicker({ value, recent, onChange }: { value: string; recent: readonly string[]; onChange: (v: string) => void }) {
  return (
    <View>
      <Field
        label="Client code"
        icon="person"
        value={value}
        onChangeText={onChange}
        maxLength={16}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="JD-04"
        help="A short code, not a name, date of birth or diagnosis."
      />
      {recent.length > 0 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Recent client codes" style={styles.recent}>
          {recent.map((c) => <Chip key={c} label={c} on={c === value.trim()} onPress={() => onChange(c)} />)}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ recent: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -4, marginBottom: 12 } });
