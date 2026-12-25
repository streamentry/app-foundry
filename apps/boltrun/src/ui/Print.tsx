import type { ReactNode } from 'react';
import { Text, View, type TextProps, type TextStyle } from 'react-native';
import {
  fraction,
  sayLength,
  sayOrder,
  writeLength,
  writeOrder,
  yardFraction,
  type Ruler,
} from '../core/grain.ts';
import type { Colors } from './colors.ts';
import { TAPE_FACE, useColors } from './looks.ts';

const CUTS = {
  heading: { fontFamily: TAPE_FACE, fontSize: 24 },
  section: { fontFamily: TAPE_FACE, fontSize: 18 },
  name: { fontSize: 17, fontWeight: '600' },
  text: { fontSize: 15, lineHeight: 21 },
  press: { fontSize: 16, fontWeight: '600' },
  fine: { fontSize: 13, lineHeight: 18 },
} as const satisfies Record<string, TextStyle>;
export type Tone = Exclude<keyof Colors, 'parts' | 'table' | 'cloth' | 'line'>;

type PrintProps = Omit<TextProps, 'style'> & {
  readonly as?: keyof typeof CUTS;
  readonly tone?: Tone;
  readonly grow?: boolean;
  readonly children: ReactNode;
};
/** All running text. Follows the text size of the phone without a limit. */
export function Print({ as = 'text', tone = 'ink', grow = false, children, ...rest }: PrintProps) {
  const colors = useColors();
  return (
    <Text
      {...rest}
      style={[
        CUTS[as],
        { color: colors[tone], flexShrink: 1 },
        grow && { flexGrow: 1, flexBasis: 0 },
      ]}
    >
      {children}
    </Text>
  );
}
export const Heading = ({ children }: { children: string }) => (
  <Print as="section" accessibilityRole="header">
    {children}
  </Print>
);

/**
 * A length as it stands on a tape: whole units, then a small fraction, numerator over denominator. `order` reads yards or
 * meters, `piece` inches or centimeters.
 */
export function Reading({
  grains,
  ruler,
  of = 'piece',
  size = 30,
  tone = 'ink',
}: {
  readonly grains: number;
  readonly ruler: Ruler;
  readonly of?: 'order' | 'piece';
  readonly size?: number;
  readonly tone?: Tone;
}) {
  const colors = useColors();
  const order = of === 'order';
  const written = order ? writeOrder(grains, ruler) : writeLength(grains, ruler);
  const said = order ? sayOrder(grains, ruler) : sayLength(grains, ruler);
  const split = written.lastIndexOf(' ');
  const [number, unit] = [written.slice(0, split), written.slice(split + 1)];
  const { whole, top, bottom } = order ? yardFraction(grains) : fraction(grains);
  const inches = ruler === 'inch';
  const face: TextStyle = {
    fontFamily: TAPE_FACE,
    color: colors[tone],
    fontVariant: ['tabular-nums'],
  };
  const small = { ...face, fontSize: Math.max(11, size * 0.4) };
  return (
    <View
      accessible
      accessibilityLabel={said}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Math.max(3, size * 0.09) }}
    >
      {!inches || whole > 0 || top === 0 ? (
        <Text style={{ ...face, fontSize: size }}>{inches ? whole : number}</Text>
      ) : null}
      {inches && top > 0 ? (
        <View style={{ alignItems: 'center' }}>
          <Text style={small}>{top}</Text>
          <View style={{ alignSelf: 'stretch', height: 1.5, backgroundColor: colors[tone] }} />
          <Text style={small}>{bottom}</Text>
        </View>
      ) : null}
      <Text style={{ ...small, alignSelf: 'flex-end', paddingBottom: size * 0.16 }}>{unit}</Text>
    </View>
  );
}
