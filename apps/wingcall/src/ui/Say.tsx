import type { ReactNode } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { TYPED, useInk } from './look.ts';
import type { Palette } from './palette.ts';

const AS = {
  end: { fontFamily: TYPED, fontSize: 44, fontWeight: '700', letterSpacing: -2 },
  runClock: { fontFamily: TYPED, fontSize: 56, fontWeight: '700', letterSpacing: -2 },
  title: { fontSize: 26, fontWeight: '700' },
  head: { fontSize: 19, fontWeight: '700' },
  people: { fontSize: 17, fontWeight: '600' },
  piece: { fontSize: 15, fontStyle: 'italic' },
  body: { fontSize: 16, lineHeight: 22 },
  key: { fontSize: 16, fontWeight: '600' },
  small: { fontSize: 13, lineHeight: 18 },
  time: { fontFamily: TYPED, fontSize: 13 },
  band: { fontFamily: TYPED, fontSize: 12 },
  figure: { fontFamily: TYPED, fontSize: 22, fontWeight: '700' },
} satisfies Record<string, TextStyle>;
export type Voice = keyof typeof AS;
export type Shade = Exclude<keyof Palette, 'page' | 'sheet' | 'line'>;

/** All text. It grows with the text size of the phone, without a limit. */
export function Say({
  as = 'body',
  shade = 'ink',
  style,
  children,
  ...rest
}: Omit<TextProps, 'style'> & {
  as?: Voice;
  shade?: Shade;
  style?: TextStyle;
  children: ReactNode;
}) {
  const ink = useInk();
  return (
    <Text {...rest} style={[AS[as], { color: ink[shade] }, style]}>
      {children}
    </Text>
  );
}
