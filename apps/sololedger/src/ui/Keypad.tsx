import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { KEYPAD_LAYOUT, keypadDisplay, type DecimalSep, type KeypadKey } from '../domain/index.ts';
import { microLabel, mono, RADIUS, space, useLedgerTheme } from './theme';

interface Props {
  readonly text: string;
  readonly sep: DecimalSep;
  readonly currency: string;
  readonly onKey: (key: KeypadKey) => void;
}

const KEY_HEIGHT = 64;

function keyLabel(key: KeypadKey, sep: DecimalSep): string {
  if (key === 'back') return 'Delete last digit';
  if (key === '.') return sep === ',' ? 'Decimal comma' : 'Decimal point';
  return key;
}

function Key({ k, sep, onKey }: { k: KeypadKey; sep: DecimalSep; onKey: (key: KeypadKey) => void }) {
  const { p } = useLedgerTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={keyLabel(k, sep)}
      onPress={() => onKey(k)}
      style={({ pressed }) => [styles.key, { backgroundColor: pressed ? p.rule : p.well }]}
    >
      {k === 'back'
        ? <Icon name="undo" size={24} color={p.accent} weight="semibold" />
        : <Text style={[mono, styles.keyText, { color: p.ink }]}>{k === '.' ? (sep === ',' ? ',' : '.') : k}</Text>}
    </Pressable>
  );
}

/** The amount well and a 64pt keypad. The decimal key follows the device separator; the stored text always uses ".". */
export function Keypad({ text, sep, currency, onKey }: Props) {
  const { p } = useLedgerTheme();
  const shown = keypadDisplay(text, sep);
  return (
    <View style={styles.wrap}>
      <View accessible accessibilityRole="text" accessibilityLabel={`Amount ${shown} ${currency}`} style={[styles.well, { backgroundColor: p.panel, borderColor: p.ink }]}>
        <Text style={[microLabel, { color: p.muted }]}>{currency}</Text>
        <Text style={[mono, styles.amount, { color: text === '' ? p.muted : p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{shown}</Text>
      </View>
      {KEYPAD_LAYOUT.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map((k) => <Key key={k} k={k} sep={sep} onKey={onKey} />)}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s, marginBottom: space.l },
  well: { borderWidth: 1.5, borderRadius: RADIUS.panel, paddingHorizontal: space.l, paddingVertical: space.s, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, minHeight: 72 },
  amount: { flex: 1, fontSize: 40, fontWeight: '700', textAlign: 'auto' },
  row: { flexDirection: 'row', gap: space.s },
  key: { flex: 1, height: KEY_HEIGHT, borderRadius: RADIUS.panel, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 28, fontWeight: '600' },
});
