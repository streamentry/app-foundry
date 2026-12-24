import { Text, useWindowDimensions, type TextProps, type TextStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { Palette } from './palette.ts';
import { usePalette } from './theme.ts';

const KINDS = {
  /** A page's own name. */
  title: { fontSize: 30, fontWeight: '800' },
  name: { fontSize: 18, fontWeight: '700' },
  body: { fontSize: 16 },
  small: { fontSize: 14 },
  /** The printed heads of the form: OUT, BACK, HOLDS. */
  head: { fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' },
  /** Counts on a stub. */
  count: { fontSize: 20, fontWeight: '900', fontVariant: ['tabular-nums'] },
  /** Counts on the door slip, stencilled large. */
  stencil: { fontSize: 32, fontWeight: '900', fontVariant: ['tabular-nums'] },
} as const satisfies Record<string, TextStyle>;

export type Tone = keyof Palette;

/** All text in the app. It follows the phone's text size without a limit; counts shrink to fit instead of clipping. */
export function Say({
  kind = 'body',
  tone = 'ink',
  style,
  ...text
}: TextProps & { kind?: keyof typeof KINDS; tone?: Tone }) {
  const p = usePalette();
  const figure = kind === 'count' || kind === 'stencil';
  return (
    <Text
      {...(figure ? { numberOfLines: 1, adjustsFontSizeToFit: true } : {})}
      {...(kind === 'title' ? { accessibilityRole: 'header' as const } : {})}
      {...text}
      style={[KINDS[kind], { color: p[tone] }, style]}
    />
  );
}

const MOST_GROWTH = 1.8;

/** A symbol that grows with the words beside it. Hidden from screen readers: the words say it. */
export function Mark({
  name,
  size = 18,
  tone = 'ink',
}: {
  name: IconName;
  size?: number;
  tone?: Tone;
}) {
  const p = usePalette();
  const { fontScale } = useWindowDimensions();
  const grown = Math.round(size * Math.min(MOST_GROWTH, Math.max(1, fontScale)));
  return <Icon name={name} size={grown} color={p[tone]} weight="semibold" />;
}
