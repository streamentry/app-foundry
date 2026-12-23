import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { keypadPress, type KeypadKey } from '../../domain/temperature.ts';
import { t } from '../../i18n';
import { SEP } from '../numbers.ts';
import { fonts, radius, space, tabular, useCompact, useHoldTheme } from '../theme.ts';
import { Text } from '../Text';

const ROWS: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['sign', '0', '.'],
];

const spoken = (key: KeypadKey): string => {
  if (key === '.') return t('keypad.decimal');
  if (key === 'sign') return t('keypad.sign');
  if (key === 'back') return t('keypad.back');
  return key;
};

export function EraseKey({ text, onChange }: { text: string; onChange: (next: string) => void }) {
  const { p } = useHoldTheme();
  return (
    <Pressable
      testID="key-back"
      accessibilityRole="button"
      accessibilityLabel={spoken('back')}
      accessibilityState={{ disabled: text === '' }}
      disabled={text === ''}
      onPress={() => onChange(keypadPress(text, 'back'))}
      onLongPress={() => onChange('')}
      style={({ pressed }) => [styles.erase, { opacity: text === '' ? 0.25 : pressed ? 0.5 : 1 }]}
    >
      <Icon name="erase" size={28} color={p.muted} weight="medium" />
    </Pressable>
  );
}

/**
 * Number pad for a gloved or wet thumb: three keys fill the width of the sheet. Digits keep their order in
 * right-to-left layouts, and keys get shorter on small screens or with large text so Save stays in view.
 */
export function Keypad({ text, onChange }: { text: string; onChange: (next: string) => void }) {
  const { p } = useHoldTheme();
  const compact = useCompact();
  return (
    <View style={styles.grid}>
      {ROWS.map((row) => (
        <View key={row.join('')} style={styles.line}>
          {row.map((k) => (
            <Pressable
              key={k}
              testID={`key-${k === '.' ? 'point' : k}`}
              accessibilityRole="button"
              accessibilityLabel={spoken(k)}
              onPress={() => onChange(keypadPress(text, k))}
              style={({ pressed }) => [styles.key, { height: compact ? 50 : 62, backgroundColor: pressed ? p.rule : p.panel, borderColor: p.rule }]}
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
  grid: { gap: space.s, direction: 'ltr' },
  line: { flexDirection: 'row', gap: space.s },
  key: { flex: 1, borderRadius: radius.control, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontFamily: fonts.figure, fontSize: 30, fontWeight: '600' },
  erase: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
});
