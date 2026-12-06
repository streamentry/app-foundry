import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { Button } from './components';
import { placeName } from './format';
import { pickPlaces } from './placeBridge';
import { MIN_TARGET, RADIUS, space, useBorderTheme } from './theme';

/** A button that looks like a field and opens the place picker for one place. */
export function PlaceField({ label, value, onChange }: { label: string; value: string | null; onChange: (code: string) => void }) {
  const { p } = useBorderTheme();
  const text = value ? `${placeName(value)} (${value})` : 'Choose place';
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? placeName(value) : 'not chosen'}`}
        accessibilityHint="Opens a list of places"
        onPress={() => { void pickPlaces(value ? [value] : [], false).then((picked) => { if (picked?.[0]) onChange(picked[0]); }); }}
        style={[styles.input, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Icon name="location" size={20} color={p.accent} weight="semibold" />
        <Text style={[styles.text, { color: value ? p.ink : p.muted }]}>{text}</Text>
        <Icon name="chevronDown" size={18} color={p.muted} />
      </Pressable>
    </View>
  );
}

/** The chosen places as code chips, with a button that opens the picker for several. */
export function PlacesField({ label, values, onChange, error }: { label: string; values: readonly string[]; onChange: (codes: string[]) => void; error?: string | null }) {
  const { p } = useBorderTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.chips}>
        {values.map((code) => (
          <View key={code} accessible accessibilityLabel={placeName(code)} style={[styles.chip, { backgroundColor: p.well, borderColor: p.rule }]}>
            <Text style={[styles.chipText, { color: p.ink }]}>{code}</Text>
          </View>
        ))}
      </View>
      <Button
        kind="quiet"
        icon="location"
        label={values.length === 0 ? 'Choose places' : 'Change places'}
        accessibilityLabel={values.length === 0 ? 'Choose the places this rule counts' : 'Change the places this rule counts'}
        onPress={() => { void pickPlaces(values, true).then((picked) => { if (picked) onChange(picked); }); }}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.over }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 6, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: space.m, flexDirection: 'row', alignItems: 'center', gap: space.s },
  text: { flex: 1, fontSize: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: 32, paddingHorizontal: space.m, borderWidth: 1, borderRadius: RADIUS.chip, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 15, fontWeight: '800' },
  help: { fontSize: 14, lineHeight: 20, marginTop: space.xs },
});
