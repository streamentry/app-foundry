import { StyleSheet, Text, View } from 'react-native';
import type { Category } from '../domain/index.ts';
import { Chip } from './fields';
import { categoryIcon, space, useLedgerTheme } from './theme';

/** The owner's categories as selectable chips, each with its glyph. */
export function CategoryChips({ categories, value, onChange }: { categories: readonly Category[]; value: string | null; onChange: (id: string) => void }) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel="Category">
      <Text style={[styles.label, { color: p.ink }]}>Category</Text>
      <View style={styles.chips}>
        {categories.map((c) => <Chip key={c.id} icon={categoryIcon(c.id)} label={c.name} on={c.id === value} onPress={() => onChange(c.id)} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
