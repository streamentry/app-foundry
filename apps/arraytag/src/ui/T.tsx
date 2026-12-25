import type { ReactNode } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { MONO, useColors } from './look.ts';
import type { Palette } from './palette.ts';

const VOICES = {
  title: { fontSize: 28, fontWeight: '800' },
  head: { fontSize: 20, fontWeight: '700' },
  body: { fontSize: 16 },
  strong: { fontSize: 16, fontWeight: '700' },
  small: { fontSize: 13, lineHeight: 18 },
  code: { fontSize: 16, fontFamily: MONO, fontWeight: '600' },
  serial: { fontSize: 26, fontFamily: MONO, fontWeight: '700' },
} as const satisfies Record<string, TextStyle>;

type Props = TextProps & {
  readonly as?: keyof typeof VOICES;
  readonly tone?: Exclude<keyof Palette, 'tones'>;
  readonly children: ReactNode;
};
export function T({ as = 'body', tone = 'ink', style, ...rest }: Props) {
  const colors = useColors();
  return <Text {...rest} style={[VOICES[as], { color: colors[tone] }, style]} />;
}
