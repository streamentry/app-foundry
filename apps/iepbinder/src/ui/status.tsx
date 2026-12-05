import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { RADIUS, type Tone } from './theme';

/** Status as a symbol and a word in a bordered chip. Colour is a hint, never the only signal. */
export function StatusChip({ tone }: { tone: Tone }) {
  return (
    <View accessible accessibilityLabel={`Status: ${tone.label}`} style={[styles.chip, { borderColor: tone.color }]}>
      <Icon name={tone.icon} size={14} color={tone.color} weight="bold" />
      <Text style={[styles.text, { color: tone.color }]}>{tone.label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700', letterSpacing: 0.9 },
});
