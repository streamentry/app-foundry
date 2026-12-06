import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MIN_TARGET, RADIUS, space, useUnitTheme } from './theme';

/**
 * Pause as two bars. The icon registry has no pause symbol yet (suggested: iOS "pause.fill", Android "pause"),
 * so this one standard glyph is drawn with Views until the registry has it.
 */
export function PauseButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  const { p } = useUnitTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Pause timing"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { borderColor: p.rule, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }]}
    >
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.glyph}>
        <View style={[styles.bar, { backgroundColor: p.ink }]} />
        <View style={[styles.bar, { backgroundColor: p.ink }]} />
      </View>
      <Text style={[styles.text, { color: p.ink }]}>Pause</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: MIN_TARGET + 6, borderRadius: RADIUS.chip, borderWidth: 1.5, flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, flex: 1 },
  glyph: { flexDirection: 'row', gap: 4 },
  bar: { width: 5, height: 17, borderRadius: 2 },
  text: { fontSize: 17, fontWeight: '700' },
});
