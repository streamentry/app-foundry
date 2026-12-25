import type { ReactNode } from 'react';
import { Platform, Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';
import { useColors } from './look.ts';
import type { Palette } from './palette.ts';

/** Price-board lettering. Rockwell comes with iOS; Android has no slab serif and gets its bold sans. */
export const SLAB: TextStyle = Platform.select<TextStyle>({
  ios: { fontFamily: 'Rockwell-Bold' },
  default: { fontFamily: 'sans-serif', fontWeight: '700', fontVariant: ['tabular-nums'] },
});

const VOICE = {
  readout: { ...SLAB, fontSize: 48, lineHeight: 56 },
  balance: { ...SLAB, fontSize: 40, lineHeight: 48 },
  title: { ...SLAB, fontSize: 28, lineHeight: 34 },
  line: { ...SLAB, fontSize: 21, lineHeight: 28 },
  text: { fontSize: 16, lineHeight: 23 },
  small: { fontSize: 14, lineHeight: 19 },
  action: { fontSize: 17, lineHeight: 23, fontWeight: '700' },
} satisfies Record<string, TextStyle>;
/** The two readouts are the largest thing on their page already. */
const GROWTH: Partial<Record<keyof typeof VOICE, number>> = { readout: 1.4, balance: 1.4 };

type Props = Omit<TextProps, 'style'> & {
  as?: keyof typeof VOICE;
  color?: keyof Palette;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
};
export function Say({ as = 'text', color = 'ink', style, children, ...rest }: Props) {
  const colors = useColors();
  const readout = GROWTH[as] !== undefined;
  return (
    <Text
      maxFontSizeMultiplier={GROWTH[as]}
      adjustsFontSizeToFit={readout}
      numberOfLines={readout ? 1 : undefined}
      {...rest}
      style={[VOICE[as], { color: colors[color] }, style]}
    >
      {children}
    </Text>
  );
}
