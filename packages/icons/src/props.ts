import type { ColorValue, StyleProp, ViewStyle } from 'react-native';
import type { IconName } from './registry';

export type IconWeight = 'light' | 'regular' | 'medium' | 'semibold' | 'bold';

export interface IconProps {
  name: IconName;
  /** Point size. Defaults to 22, which sits well beside 16–17pt text. */
  size?: number;
  color: ColorValue;
  /** iOS stroke weight. Android always uses the bundled regular Material Symbols font. */
  weight?: IconWeight;
  /**
   * Gives a standalone icon an accessible name. Omit it when the icon sits beside a
   * visible label or inside a control that already has one: the icon is then hidden
   * from screen readers so nothing is read twice.
   */
  label?: string;
  style?: StyleProp<ViewStyle>;
}
