import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { INCH } from '../core/grain.ts';
import type { Cloth } from '../core/layout.ts';
import { ClothPicture } from './ClothPicture.tsx';
import { useColors } from './looks.ts';
import { Print } from './Print.tsx';

const BARE: Cloth = {
  width: 54 * INCH,
  repeatV: 27 * INCH,
  repeatH: 0,
  motifX: null,
  halfDrop: false,
  oneWay: false,
  mayRailroad: false,
};
/** Nothing here yet: a roll with nothing on it, one line, one hint, and what to do. */
export function EmptyRoll({
  icon,
  words: [title, hint],
  children,
}: {
  readonly icon: IconName;
  readonly words: readonly [title: string, hint: string];
  readonly children?: ReactNode;
}) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  return (
    <View style={{ gap: 14, paddingVertical: 26 }}>
      <View style={{ marginEnd: -40, overflow: 'hidden', justifyContent: 'center' }}>
        <ClothPicture
          lying
          cloth={BARE}
          length={8 * 27 * INCH}
          scale={Math.min(width, 700) / (7 * 27 * INCH)}
        />
        <View style={{ position: 'absolute', start: 26 }}>
          <Icon name={icon} size={46} color={colors.chalk} />
        </View>
      </View>
      <Print as="heading" accessibilityRole="header">
        {title}
      </Print>
      <Print tone="chalk">{hint}</Print>
      {children}
    </View>
  );
}
