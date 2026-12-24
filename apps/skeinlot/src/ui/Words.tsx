import type { ReactNode } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { BOOK, PRINT, useInk } from './look.ts';
import type { Palette } from './palette.ts';

const SET = {
  masthead: { fontFamily: BOOK, fontSize: 26, fontWeight: '600' },
  title: { fontFamily: BOOK, fontSize: 30, fontWeight: '600' },
  answer: { fontFamily: BOOK, fontSize: 27, lineHeight: 33, fontWeight: '600' },
  figure: { fontFamily: BOOK, fontSize: 34, fontWeight: '500', fontVariant: ['lining-nums'] },
  name: { fontFamily: BOOK, fontSize: 20, fontWeight: '600' },
  color: { fontFamily: BOOK, fontSize: 17, fontStyle: 'italic' },
  body: { fontFamily: PRINT, fontSize: 16, lineHeight: 22 },
  action: { fontFamily: PRINT, fontSize: 17, fontWeight: '600' },
  small: { fontFamily: PRINT, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export type Tone = keyof Omit<Palette, 'felt' | 'band' | 'rule'>;

/** All text goes through here. It follows the phone's text size without a limit. */
export function Words({
  set = 'body',
  tone = 'ink',
  style,
  children,
  ...rest
}: Omit<TextProps, 'style'> & {
  set?: keyof typeof SET;
  tone?: Tone;
  style?: TextStyle;
  children: ReactNode;
}) {
  const ink = useInk();
  return (
    <Text {...rest} style={[SET[set], { color: ink[tone] }, style]}>
      {children}
    </Text>
  );
}
