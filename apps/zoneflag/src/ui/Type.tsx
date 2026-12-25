import { Text, type TextProps, type TextStyle } from 'react-native';
import { DIGITS, useLook, type Look } from './look.ts';

const CUTS = {
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  name: { fontSize: 20, fontWeight: '700' },
  text: { fontSize: 16, lineHeight: 22 },
  strong: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  small: { fontSize: 13, lineHeight: 18 },
  digits: { fontSize: 34, fontWeight: '900', fontFamily: DIGITS, fontVariant: ['tabular-nums'] },
} as const satisfies Readonly<Record<string, TextStyle>>;
export type Cut = keyof typeof CUTS;

/** All words on the sheets. They follow the size set on the phone, without an upper end. */
export function Type({
  cut = 'text',
  hue = 'ink',
  style,
  ...rest
}: TextProps & { cut?: Cut; hue?: keyof Look }) {
  const look = useLook();
  return (
    <Text
      accessibilityRole={cut === 'title' || cut === 'name' ? 'header' : undefined}
      {...rest}
      style={[CUTS[cut], { color: look[hue] }, style]}
    />
  );
}
