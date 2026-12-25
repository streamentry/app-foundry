import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@foundry/icons';
import {
  entryOf,
  FRACTION_KEYS,
  grainsOf,
  press,
  sayLength,
  START_ENTRY,
  type Entry,
  type Ruler,
} from '../core/grain.ts';
import { PAD } from '../words.ts';
import { REACH, useColors, useLargeType } from './looks.ts';
import { Print, Reading } from './Print.tsx';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const EIGHTHS = FRACTION_KEYS.filter((k) => k !== '1/16');

/**
 * Lengths as they are read off a tape: digits, then an eighth, then perhaps a sixteenth on top. The first digit replaces
 * what was there; a fraction, the point or a step back goes on from it. A length nobody touches keeps every grain it has, also when it was measured with the other ruler.
 */
export function TapePad({
  ruler,
  grains,
  onChange,
}: {
  readonly ruler: Ruler;
  /** The length as it is when the pad opens. */
  readonly grains: number;
  readonly onChange: (grains: number) => void;
}) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const large = useLargeType();
  const hit = (key: string) => (): void => {
    const next = press(
      entry ?? (/^\d$/.test(key) ? START_ENTRY : entryOf(grains, ruler)),
      key,
      ruler,
    );
    setEntry(next);
    onChange(grainsOf(next, ruler));
  };
  const inches = ruler === 'inch';
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {DIGITS.map((d) => (
          <Key key={d} label={d} onPress={hit(d)} />
        ))}
        {inches ? null : <Key label="." spoken={PAD.point} onPress={hit('.')} />}
        <Key label="0" onPress={hit('0')} />
        <Key icon spoken={PAD.back} onPress={hit('back')} />
      </View>
      {inches ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {EIGHTHS.map((k) => (
            <Key
              key={k}
              small={!large}
              label={k}
              spoken={sayLength(grainsOf(press(START_ENTRY, k, ruler), ruler), ruler)}
              onPress={hit(k)}
            />
          ))}
          <Key small={!large} label="+ 1/16" spoken={PAD.sixteenth} onPress={hit('1/16')} />
        </View>
      ) : null}
    </View>
  );
}

function Key({
  label,
  spoken,
  icon = false,
  small = false,
  onPress,
}: {
  readonly label?: string;
  readonly spoken?: string;
  readonly icon?: boolean;
  readonly small?: boolean;
  readonly onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="keyboardkey"
      accessibilityLabel={spoken ?? label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: REACH,
        flexGrow: 1,
        flexBasis: small ? '22%' : '30%',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 2,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: pressed ? colors.line : colors.cloth,
      })}
    >
      {icon ? (
        <Icon name="erase" size={22} color={colors.ink} />
      ) : (
        <Print as={small ? 'press' : 'section'}>{label}</Print>
      )}
    </Pressable>
  );
}

/** A length with its name: touch it and the pad opens below. */
export function LengthLine({
  label,
  grains,
  ruler,
  open,
  none,
  onOpen,
}: {
  readonly label: string;
  readonly grains: number | null;
  readonly ruler: Ruler;
  readonly open: boolean;
  /** Said instead of a length of zero, or of none. */
  readonly none?: string;
  readonly onOpen: () => void;
}) {
  const colors = useColors();
  const empty = grains === null || (grains === 0 && none !== undefined);
  const said = empty ? (none ?? '') : sayLength(grains, ruler);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${said}`}
      accessibilityState={{ expanded: open }}
      onPress={onOpen}
      style={{
        minHeight: 56,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 2,
        borderWidth: open ? 2 : 1,
        borderColor: open ? colors.ink : colors.line,
        backgroundColor: colors.cloth,
      }}
    >
      <Icon name="ruler" size={18} color={colors.chalk} />
      <Print as="name" grow>
        {label}
      </Print>
      {empty ? (
        <Print tone="chalk">{none ?? ''}</Print>
      ) : (
        <Reading grains={grains} ruler={ruler} size={24} />
      )}
      <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} color={colors.link} />
    </Pressable>
  );
}
