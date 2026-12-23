import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { keypadPress, type KeypadKey } from '../../domain/temperature.ts';
import { t } from '../../i18n';
import { SEP } from '../numbers.ts';
import { fonts, MIN_TARGET, radius, space, tabular, useHoldTheme, useShort, useSideways, useStacked } from '../theme.ts';
import { Text } from '../Text';

const KEY_MAX = 62;

const ROWS: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['sign', '0', '.'],
];

/** Beside the reading on a phone turned sideways there is only height for three rows; 1 to 9 stay where they are. */
const SIDEWAYS_ROWS: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3', 'sign'],
  ['4', '5', '6', '.'],
  ['7', '8', '9', '0'],
];

/** Height of the keypad with every key at full size. */
export const KEYPAD_MAX = ROWS.length * KEY_MAX + (ROWS.length - 1) * space.s;

const spoken = (key: KeypadKey): string => {
  if (key === '.') return t('keypad.decimal');
  if (key === 'sign') return t('keypad.sign');
  if (key === 'back') return t('keypad.back');
  return key;
};

export function EraseKey({ text, onChange }: { text: string; onChange: (next: string) => void }) {
  const { p } = useHoldTheme();
  const short = useShort();
  return (
    <Pressable
      testID="key-back"
      accessibilityRole="button"
      accessibilityLabel={spoken('back')}
      accessibilityState={{ disabled: text === '' }}
      disabled={text === ''}
      onPress={() => onChange(keypadPress(text, 'back'))}
      onLongPress={() => onChange('')}
      style={({ pressed }) => [styles.erase, short && styles.eraseShort, { opacity: text === '' ? 0.25 : pressed ? 0.5 : 1 }]}
    >
      <Icon name="erase" size={28} color={p.muted} weight="medium" />
    </Pressable>
  );
}

/**
 * Number pad for a gloved or wet thumb: large keys that fill the width they are given. Digits keep their order in
 * right-to-left layouts. Keys take the height that is free, up to `KEY_MAX`, and never go below a full touch target, so
 * the last row stays in view when a recheck note or a small screen leaves less room.
 */
export function Keypad({ text, onChange }: { text: string; onChange: (next: string) => void }) {
  const { p } = useHoldTheme();
  const rows = useSideways() ? SIDEWAYS_ROWS : ROWS;
  const minHeight = Math.max(MIN_TARGET, useStacked() ? 50 : 0);
  return (
    <View style={styles.grid}>
      {rows.map((row) => (
        <View key={row.join('')} style={[styles.line, { minHeight }]}>
          {row.map((k) => (
            <Pressable
              key={k}
              testID={`key-${k === '.' ? 'point' : k}`}
              accessibilityRole="button"
              accessibilityLabel={spoken(k)}
              onPress={() => onChange(keypadPress(text, k))}
              style={({ pressed }) => [styles.key, { backgroundColor: pressed ? p.rule : p.panel, borderColor: p.rule }]}
            >
              {k === 'sign'
                ? <Icon name="plusMinus" size={24} color={p.ink} weight="semibold" />
                : <Text maxFontSizeMultiplier={1.4} style={[styles.keyText, tabular, { color: p.ink }]}>{k === '.' ? SEP : k}</Text>}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexGrow: 1, maxHeight: KEYPAD_MAX, gap: space.s, direction: 'ltr' },
  line: { flexGrow: 1, flexDirection: 'row', gap: space.s },
  key: { flex: 1, borderRadius: radius.control, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontFamily: fonts.figure, fontSize: 30, fontWeight: '600' },
  erase: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  eraseShort: { height: MIN_TARGET },
});
