import type { ReactNode } from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import type { Paint } from './paint.ts';
import { LEAN, usePaint } from './style.ts';

const KINDS = {
  /** The one figure of a page. */
  sum: { ...LEAN, fontSize: 46, lineHeight: 56 },
  /** Days on the stub of a core's own page. */
  days: { ...LEAN, fontSize: 30, lineHeight: 38 },
  /** Days on a stub, sums on a bin. */
  figure: { ...LEAN, fontSize: 26, lineHeight: 33 },
  part: { ...LEAN, fontSize: 20, lineHeight: 27 },
  head: { fontSize: 17, lineHeight: 23, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22 },
  strong: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  small: { fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

type Props = Omit<TextProps, 'style'> & {
  children: ReactNode;
  kind?: keyof typeof KINDS;
  tone?: keyof Paint;
  style?: TextStyle;
};

export function Txt({ kind = 'body', tone = 'ink', style, ...rest }: Props) {
  const paint = usePaint();
  return <Text {...rest} style={[KINDS[kind], { color: paint[tone] }, style]} />;
}
