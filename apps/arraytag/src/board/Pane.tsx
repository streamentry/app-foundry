import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { MONO, useColors } from '../ui/look.ts';
import { MOST_SCALE } from './size.ts';
import { StringMark } from './StringMark.tsx';

type Props = {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  /** Last signs of the serial, or empty. */
  readonly tail: string;
  readonly look: number | null;
  /** "A5" */
  readonly wired: string;
  readonly next: boolean;
  /** Something about this module is in the checks. */
  readonly flagged: boolean;
  /** `gone`: no module here. `ghost`: the same, but the shape is being changed. */
  readonly state: 'module' | 'gone' | 'ghost';
  readonly spoken: string;
  readonly hint: string;
  readonly onPress: (id: string) => void;
};

/** One place on the roof. Takes plain values only, so that a landing serial redraws two panes and not the whole board. */
export const Pane = memo(function Pane(props: Props) {
  const { id, width, height, tail, look, wired, next, flagged, state, spoken, hint, onPress } =
    props;
  const p = useColors();
  if (state === 'gone') return <View style={{ width, height }} />;
  const full = tail !== '';
  const small = Math.min(width, height);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${spoken}${next ? ', next' : ''}${flagged ? ', to check' : ''}`}
      accessibilityHint={hint}
      onPress={() => onPress(id)}
      style={({ pressed }) => ({
        width,
        height,
        borderRadius: 3,
        borderWidth: next ? 4 : full ? 0 : 1.5,
        borderStyle: next || state === 'module' ? 'solid' : 'dashed',
        borderColor: next ? p.chalk : state === 'ghost' ? p.line : p.soft,
        backgroundColor: full ? p.glass : pressed || next ? p.press : 'transparent',
        opacity: pressed ? 0.75 : 1,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      })}
    >
      {look === null ? null : (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            paddingVertical: 1,
            backgroundColor: p.sheet,
          }}
        >
          <StringMark look={look} size={10} />
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={MOST_SCALE}
            style={{ color: p.ink, fontSize: 11, fontWeight: '700', flexShrink: 1 }}
          >
            {wired}
          </Text>
        </View>
      )}
      {full ? (
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MOST_SCALE}
          style={{
            color: p.etched,
            fontFamily: MONO,
            fontWeight: '600',
            fontSize: Math.min(20, small / 3.7),
            marginTop: look === null ? 0 : 10,
          }}
        >
          {tail}
        </Text>
      ) : next ? (
        <Icon name="barcode" size={20} color={p.chalk} />
      ) : state === 'ghost' ? (
        <Icon name="add" size={18} color={p.soft} />
      ) : null}
      {flagged ? (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            padding: 1,
            backgroundColor: p.sheet,
          }}
        >
          <Icon name="warning" size={13} color={p.warn} />
        </View>
      ) : null}
    </Pressable>
  );
});
