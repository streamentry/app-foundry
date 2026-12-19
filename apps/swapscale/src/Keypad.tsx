import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { Key } from './entry';
import type { Ink } from './palette';
import { t, numberSymbols } from './i18n';
import { numberText } from './theme';

interface KeypadProps {
  ink: Ink;
  /** Temperature shows ±; other categories show a 00 key in the same place. */
  signed: boolean;
  onKey: (key: Key) => void;
  /** Key height; the screen shrinks it on short displays. */
  keyHeight: number;
}

type Cell = { key: Key; text?: string; icon?: IconName; spoken?: string; action?: boolean };

/**
 * Calculator-order keypad (7 8 9 on top) with tall delete and clear keys in the trailing column. It always lays out
 * left to right, also in Arabic and Hebrew, like the phone's own calculator.
 */
function KeypadView({ ink, signed, onKey, keyHeight }: KeypadProps) {
  const digits: Cell[][] = [
    [{ key: '7', text: '7' }, { key: '8', text: '8' }, { key: '9', text: '9' }],
    [{ key: '4', text: '4' }, { key: '5', text: '5' }, { key: '6', text: '6' }],
    [{ key: '1', text: '1' }, { key: '2', text: '2' }, { key: '3', text: '3' }],
    [signed ? { key: 'sign', icon: 'plusMinus', spoken: t.signKey, action: true } : { key: '00', text: '00', spoken: t.doubleZero, action: true },
      { key: '0', text: '0' }, { key: 'decimal', text: numberSymbols.decimal, spoken: t.decimalKey }],
  ];
  const actions: Cell[] = [
    { key: 'back', icon: 'erase', spoken: t.backKey, action: true },
    { key: 'clear', icon: 'clearEntry', spoken: t.clearKey, action: true },
  ];
  const gap = 8;
  const button = (cell: Cell, height: number) => (
    <Pressable key={cell.key} onPress={() => onKey(cell.key)} accessibilityRole="button" accessibilityLabel={cell.spoken ?? cell.text}
      style={({ pressed }) => ({
        flex: 1, height, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? ink.keyPressed : cell.action ? ink.plateRaised : ink.key, borderWidth: 1, borderColor: ink.rule,
      })}>
      {cell.icon
        ? <Icon name={cell.icon} size={24} color={ink.ink} />
        : <Text maxFontSizeMultiplier={1.3} style={{ color: ink.ink, fontSize: 26, fontWeight: '500', ...numberText }}>{cell.text}</Text>}
    </Pressable>
  );
  return (
    <View accessibilityLabel={t.keypad} style={{ direction: 'ltr', flexDirection: 'row', gap }}>
      <View style={{ flex: 3, gap }}>
        {digits.map((row, r) => <View key={r} style={{ flexDirection: 'row', gap }}>{row.map((cell) => button(cell, keyHeight))}</View>)}
      </View>
      <View style={{ flex: 1, gap }}>
        {actions.map((cell) => <View key={cell.key} style={{ flexDirection: 'row' }}>{button(cell, keyHeight * 2 + gap)}</View>)}
      </View>
    </View>
  );
}

export const Keypad = memo(KeypadView);
