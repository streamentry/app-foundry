import type { ReactElement } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Icon } from '@foundry/icons';
import { press } from '../domain/typed.ts';
import { DO, SPOKEN } from '../words.ts';
import { IconButton } from './press.tsx';
import { SLAB, Say } from './Say.tsx';
import { SIZE, useColors, useSideways } from './look.ts';

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;
const GAP = 6;

function Key({
  label,
  children,
  onPress,
  disabled = false,
  main = false,
  style,
}: {
  label: string;
  children: string | ReactElement;
  onPress: () => void;
  disabled?: boolean;
  main?: boolean;
  style?: ViewStyle;
}) {
  const colors = useColors();
  // Lying down, a small phone has room for four rows of 48 but not of 56.
  const least = useSideways() ? SIZE.touch : SIZE.wet;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      // A wet thumb slides before it lifts. The key still counts.
      pressRetentionOffset={40}
      onPress={onPress}
      style={({ pressed }) => [
        {
          flex: 1,
          minHeight: least,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: SIZE.corner,
          borderWidth: main ? 2 : 0,
          borderColor: colors.chalk,
          backgroundColor: main ? colors.oxblood : pressed ? colors.counter : colors.key,
          opacity: disabled ? 0.45 : main && pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {typeof children === 'string' ? (
        <Say
          as="action"
          color={main ? 'onox' : 'chalk'}
          maxFontSizeMultiplier={1.6}
          style={main ? { textAlign: 'center' } : { ...SLAB, fontSize: 26, lineHeight: 32 }}
        >
          {children}
        </Say>
      ) : (
        children
      )}
    </Pressable>
  );
}

/** The number pad. Figures on three sides, and at the end side one tall key that takes the entry. */
export function Pad({
  text,
  places,
  onChange,
  action = DO.next,
  spoken,
  ready,
  onDone,
}: {
  text: string;
  places: number;
  onChange: (text: string) => void;
  action?: string;
  spoken: string;
  ready: boolean;
  onDone: () => void;
}) {
  const colors = useColors();
  const type = (key: string) => (): void => {
    Haptics.selectionAsync().catch(() => undefined);
    onChange(press(text, key, places));
  };
  const figure = (key: string) => (
    <Key key={key} label={key} onPress={type(key)}>
      {key}
    </Key>
  );
  const row: ViewStyle = { flexDirection: 'row', gap: GAP };
  // The order of the figures is the same in every language, as on a telephone.
  return (
    <View style={{ direction: 'ltr', flexDirection: 'row', gap: GAP }}>
      <View style={{ flex: 3, gap: GAP }}>
        {ROWS.map((keys) => (
          <View key={keys[0]} style={row}>
            {keys.map(figure)}
          </View>
        ))}
        <View style={row}>
          <Key label={SPOKEN.point} disabled={places === 0} onPress={type('.')}>
            .
          </Key>
          {figure('0')}
          <Key label={SPOKEN.erase} disabled={text === ''} onPress={type('<')}>
            <Icon name="erase" size={24} color={colors.chalk} />
          </Key>
        </View>
      </View>
      <View style={{ flex: 1.15 }}>
        <Key main label={spoken} disabled={!ready} onPress={onDone}>
          {action}
        </Key>
      </View>
    </View>
  );
}

/** What is typed, above the pad: a name on one side, the figure and its unit on the other, and a key to clear it. */
export function Readout({
  name,
  text,
  unit,
  spoken,
  clear,
  onClear,
}: {
  name: string;
  text: string;
  unit: string;
  spoken: string;
  /** What the clear key does, as it is read out. */
  clear: string;
  /** Null when there is nothing to clear. */
  onClear: (() => void) | null;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58 }}>
      <View
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={spoken}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingStart: 6 }}
      >
        <Say
          as="action"
          color="haze"
          numberOfLines={2}
          maxFontSizeMultiplier={1.4}
          style={{ flex: 1 }}
        >
          {name}
        </Say>
        <Say as="readout" color="chalk" style={{ flexShrink: 1 }}>
          {text === '' ? '0' : text}
        </Say>
        <Say as="action" color="haze" maxFontSizeMultiplier={1.4}>
          {unit}
        </Say>
      </View>
      <IconButton
        icon="clearEntry"
        color="chalk"
        label={clear}
        disabled={onClear === null}
        onPress={() => onClear?.()}
      />
    </View>
  );
}
