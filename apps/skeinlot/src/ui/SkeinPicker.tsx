import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { formatSkeins, MAX_TENTHS, parseSkeins } from '../domain/stash.ts';
import { pickTo, step } from '../domain/strip.ts';
import type { Shade, Tenths } from '../domain/types.ts';
import { LOT, skeins, SPOKEN } from '../strings.ts';
import { BOOK, TOUCH, useInk } from './look.ts';
import { IconButton } from './press.tsx';
import { woolOf } from './Skeins.tsx';
import { Words } from './Words.tsx';

const MOST_DRAWN = 24;
const FEWEST_DRAWN = 8;

/**
 * An amount is picked by touching skeins: the fourth one means four. Halves and tenths have their own buttons, and the
 * figure can be typed over, which is quicker for a sack of forty. `value` is null while what is typed is no amount.
 */
export function SkeinPicker({
  label,
  value,
  onChange,
  most = MAX_TENTHS,
  shade,
}: {
  label: string;
  value: Tenths | null;
  onChange: (value: Tenths | null) => void;
  most?: Tenths;
  shade: Shade | null;
}) {
  const ink = useInk();
  const [typed, setTyped] = useState<string | null>(null);
  const amount = value ?? 0;
  const set = (next: Tenths): void => {
    setTyped(null);
    onChange(next);
  };
  const drawn = Math.min(
    MOST_DRAWN,
    Math.ceil(most / 10),
    Math.max(FEWEST_DRAWN, Math.ceil(amount / 10) + 2),
  );
  return (
    <View style={{ gap: 12 }}>
      <Words set="small" tone="soft">
        {label}
      </Words>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <TextInput
          accessibilityLabel={label}
          accessibilityValue={{ text: skeins(amount) }}
          value={typed ?? formatSkeins(amount)}
          onChangeText={(text) => {
            setTyped(text);
            const read = parseSkeins(text);
            onChange(read !== null && read <= most ? read : null);
          }}
          onBlur={() => value !== null && setTyped(null)}
          keyboardType="decimal-pad"
          selectTextOnFocus
          maxLength={6}
          style={{
            minWidth: 84,
            minHeight: 56,
            paddingVertical: 4,
            fontFamily: BOOK,
            fontSize: 40,
            fontWeight: '600',
            color: value === null ? ink.short : ink.ink,
            borderBottomWidth: 1.5,
            borderBottomColor: value === null ? ink.short : ink.soft,
          }}
        />
        <Words set="name">{amount === 10 ? 'skein' : 'skeins'}</Words>
      </View>
      {value === null ? (
        <Words set="small" tone="short" accessibilityLiveRegion="polite">
          {LOT.badAmount}
        </Words>
      ) : null}
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: skeins(amount) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) =>
          set(step(amount, nativeEvent.actionName === 'increment' ? 10 : -10, 0, most))
        }
        style={{ flexDirection: 'row', flexWrap: 'wrap' }}
      >
        {Array.from({ length: drawn }, (_, i) => {
          const part = Math.min(10, Math.max(0, amount - i * 10)) / 10;
          return (
            <Pressable
              key={i}
              onPress={() => set(pickTo(amount, i, most))}
              style={{
                width: TOUCH + 4,
                height: TOUCH,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 30,
                  borderRadius: 15,
                  borderWidth: 1.5,
                  borderColor: part > 0 ? ink.ink : ink.soft,
                  overflow: 'hidden',
                  flexDirection: 'row',
                }}
              >
                <View style={{ width: `${part * 100}%`, backgroundColor: woolOf(shade) }} />
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
        <Fine
          by="½"
          down={() => set(step(amount, -5, 0, most))}
          up={() => set(step(amount, 5, 0, most))}
          half
        />
        <Fine
          by="0.1"
          down={() => set(step(amount, -1, 0, most))}
          up={() => set(step(amount, 1, 0, most))}
        />
      </View>
    </View>
  );
}

function Fine({
  by,
  down,
  up,
  half = false,
}: {
  by: string;
  down: () => void;
  up: () => void;
  half?: boolean;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <IconButton
        ringed
        icon="decrement"
        label={half ? SPOKEN.takeHalf : SPOKEN.takeTenth}
        onPress={down}
      />
      <Words
        style={{ minWidth: 30, textAlign: 'center' }}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {by}
      </Words>
      <IconButton
        ringed
        icon="increment"
        label={half ? SPOKEN.addHalf : SPOKEN.addTenth}
        onPress={up}
      />
    </View>
  );
}
