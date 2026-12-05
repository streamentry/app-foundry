import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Aircraft } from '../domain';
import { hapticSelection } from './haptics';
import { formStyles } from './components';
import { space, tabular, useTailTheme } from './theme';

/** Tail-number chips. Choosing one changes the aircraft shown on the home screen. */
export function AircraftSwitcher({ aircraft, selectedId, onSelect, onAdd }: {
  aircraft: readonly Aircraft[]; selectedId: string | null; onSelect: (id: string) => void; onAdd: () => void;
}) {
  const { p } = useTailTheme();
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Aircraft">
      {aircraft.map((a) => {
        const on = a.id === selectedId;
        return (
          <Pressable
            key={a.id}
            accessibilityRole="radio"
            accessibilityLabel={`${a.tail}${a.makeModel ? `, ${a.makeModel}` : ''}`}
            accessibilityState={{ checked: on }}
            onPress={() => {
              if (!on) hapticSelection();
              onSelect(a.id);
            }}
            style={[formStyles.chip, { borderColor: on ? p.ink : p.rule, backgroundColor: on ? p.ink : p.panel }]}
          >
            <Text style={[formStyles.chipText, tabular, { color: on ? p.canvas : p.ink }]}>{a.tail}</Text>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add another aircraft"
        onPress={onAdd}
        style={[formStyles.chip, { borderColor: p.rule, backgroundColor: 'transparent' }]}
      >
        <Text style={[formStyles.chipText, { color: p.accent }]}>+ Add aircraft</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l },
});
