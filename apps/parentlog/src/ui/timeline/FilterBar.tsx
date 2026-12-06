import { StyleSheet, View } from 'react-native';
import type { TimelineFilter } from '../../domain/index.ts';
import { Chip } from '../fields';
import { space } from '../theme';

const OPTIONS: readonly { readonly key: TimelineFilter; readonly label: string; readonly icon: 'list' | 'soon' | 'warning' | 'receipt' }[] = [
  { key: 'all', label: 'All', icon: 'list' },
  { key: 'late', label: 'Late', icon: 'soon' },
  { key: 'incidents', label: 'Incidents', icon: 'warning' },
  { key: 'expenses', label: 'Expenses', icon: 'receipt' },
];

export function FilterBar({ value, onChange }: { value: TimelineFilter; onChange: (v: TimelineFilter) => void }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Filter the log" style={styles.bar}>
      {OPTIONS.map((o) => <Chip key={o.key} icon={o.icon} label={o.label} hint={o.key === 'late' ? 'Late and missed handovers' : undefined} on={o.key === value} onPress={() => onChange(o.key)} />)}
    </View>
  );
}

const styles = StyleSheet.create({ bar: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.m } });
