import { Text, type TextProps, type TextStyle } from 'react-native';
import { STENCIL, useTint } from './look.ts';
import type { Tint } from './tint.ts';

const KINDS = {
  title: { ...STENCIL, fontSize: 30, lineHeight: 36 },
  name: { ...STENCIL, fontSize: 20, lineHeight: 25 },
  body: { fontSize: 16, lineHeight: 22 },
  strong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  small: { fontSize: 13, lineHeight: 18 },
} as const satisfies Record<string, TextStyle>;

export type SayProps = TextProps & {
  kind?: keyof typeof KINDS;
  tone?: keyof Tint;
  count?: boolean;
};

/** All text of the app. `count` keeps figures from jumping when they change. */
export function Say({ kind = 'body', tone = 'ink', count = false, style, ...rest }: SayProps) {
  const tint = useTint();
  return (
    <Text
      accessibilityRole={kind === 'title' ? 'header' : undefined}
      style={[
        KINDS[kind],
        { color: tint[tone] },
        count ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
      {...rest}
    />
  );
}
