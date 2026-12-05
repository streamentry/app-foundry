import { Pressable, StyleSheet, Text, View } from 'react-native';
import { keypadPress, type KeypadKey } from '../domain/temperature.ts';
import { SEP, showEntry } from './numbers.ts';
import { fonts, MIN_TARGET, space, tabular, useCompact, useHoldTheme } from './theme.ts';

const ROWS: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['sign', '0', '.'],
];

const LABELS: Readonly<Record<KeypadKey, string>> = {
  '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '.': SEP, sign: '±', back: '⌫',
};

const SPOKEN: Readonly<Record<KeypadKey, string>> = {
  '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '.': 'Decimal point', sign: 'Plus or minus', back: 'Delete last digit',
};

/**
 * Large keypad for entering a temperature. Digits keep their order in right-to-left layouts. Keys are 72pt
 * squares; with large text or a short screen the spacing and key size shrink so the keypad stays on screen.
 */
export function Keypad({ text, onChange, scaleLabel }: { text: string; onChange: (next: string) => void; scaleLabel: string }) {
  const { p } = useHoldTheme();
  const compact = useCompact();
  const size = compact ? Math.max(MIN_TARGET + 8, 56) : 72;
  const gap = compact ? 6 : 10;
  const shown = text === '' ? '—' : `${showEntry(text)}°`;
  const key = (k: KeypadKey) => (
    <Pressable
      key={k}
      accessibilityRole="button"
      accessibilityLabel={SPOKEN[k]}
      onPress={() => onChange(keypadPress(text, k))}
      style={({ pressed }) => [styles.key, { width: size, height: size, backgroundColor: pressed ? p.rule : p.well }]}
    >
      <Text style={[styles.keyText, tabular, { color: p.ink }]}>{LABELS[k]}</Text>
    </Pressable>
  );
  return (
    <View>
      <View style={[styles.display, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <Text
          accessibilityRole="text"
          accessibilityLabel={text === '' ? `No temperature entered, in degrees ${scaleLabel}` : `${showEntry(text)} degrees ${scaleLabel}`}
          style={[styles.value, tabular, { color: p.ink }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {shown}
        </Text>
        <Text style={[styles.unit, { color: p.muted }]}>{scaleLabel}</Text>
        {key('back')}
      </View>
      <View style={[styles.grid, { gap, direction: 'ltr' }]}>
        {ROWS.map((row, i) => (
          <View key={i} style={[styles.line, { gap }]}>{row.map(key)}</View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  display: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingStart: space.l, paddingEnd: space.s, paddingVertical: space.s, marginBottom: space.m, gap: space.s },
  value: { flex: 1, fontFamily: fonts.figure, fontSize: 56, lineHeight: 64, fontWeight: '700' },
  unit: { fontFamily: fonts.body, fontSize: 18, fontWeight: '600' },
  grid: { alignItems: 'center' },
  line: { flexDirection: 'row' },
  key: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontFamily: fonts.figure, fontSize: 34, fontWeight: '600' },
});
