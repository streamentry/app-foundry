import { StyleSheet, Text, View } from 'react-native';
import { type Aircraft } from '../domain';
import { Button } from './components';
import { radius, space, tabular, useTailTheme } from './theme';
import { displayTenths } from './numbers';

/** The current tach as the largest figure on the home screen, with the update action beside the date it was read. */
export function TachPanel({ aircraft, onUpdate }: { aircraft: Aircraft; onUpdate: () => void }) {
  const { p } = useTailTheme();
  const text = displayTenths(aircraft.tachTenths);
  return (
    <View style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View accessible accessibilityLabel={`Current tach ${text} hours, read ${aircraft.tachDate}`}>
        <Text style={[styles.label, { color: p.muted }]}>CURRENT TACH</Text>
        <View style={styles.figureRow}>
          <Text style={[styles.figure, tabular, { color: p.ink }]} adjustsFontSizeToFit numberOfLines={1}>{text}</Text>
          <Text style={[styles.unit, { color: p.muted }]}>HR</Text>
        </View>
        <Text style={[styles.date, tabular, { color: p.muted }]}>Read {aircraft.tachDate}</Text>
      </View>
      <Button label="Update tach" onPress={onUpdate} hint="Enter a new tach reading" />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: radius, padding: space.l, marginBottom: space.s },
  label: { fontSize: 13, fontWeight: '700', letterSpacing: 1.4 },
  figureRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.s },
  figure: { fontSize: 48, lineHeight: 58, flexShrink: 1 },
  unit: { fontSize: 16, fontWeight: '700', letterSpacing: 1.2 },
  date: { fontSize: 15 },
});
