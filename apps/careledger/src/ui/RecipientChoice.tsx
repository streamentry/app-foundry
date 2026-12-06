import { StyleSheet, Text, View } from 'react-native';
import type { Recipient } from '../domain/index.ts';
import { Chip } from './fields';
import { space, useLedgerTheme } from './theme';

/** Chips for the people on file, plus "No one". Names come from Settings. */
export function RecipientChoice({ people, value, onChange }: { people: readonly Recipient[]; value: string | null; onChange: (id: string | null) => void }) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel="For">
      <Text style={[styles.label, { color: p.ink }]}>For</Text>
      <View style={styles.chips}>
        <Chip label="No one" icon="person" on={value === null} onPress={() => onChange(null)} />
        {people.map((r) => <Chip key={r.id} label={r.name} icon="person" on={r.id === value} onPress={() => onChange(r.id)} />)}
      </View>
      {people.length === 0 ? <Text style={[styles.help, { color: p.muted }]}>Add a first name in Settings to tag records.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  help: { fontSize: 14, lineHeight: 20, marginTop: space.xs },
});
