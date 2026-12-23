import { I18nManager, Platform, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { ICONS, type IconName } from './registry';

/** Symbols that point along the reading direction and must flip in right-to-left layouts. */
const DIRECTIONAL: ReadonlySet<IconName> = new Set<IconName>(['chevronRight', 'chevronLeft', 'undo', 'skip']);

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

/** A native platform symbol: SF Symbols on iOS, Material Symbols on Android. */
export function Icon({ name, size = 22, color, weight = 'regular', label, style }: IconProps) {
  const symbol = ICONS[name];
  const flip = DIRECTIONAL.has(name) && I18nManager.isRTL && Platform.OS !== 'ios';
  const platformName = { ios: symbol.ios, android: symbol.android } as SymbolViewProps['name'];
  return (
    <SymbolView
      name={platformName}
      size={size}
      tintColor={color}
      weight={Platform.OS === 'ios' ? weight : undefined}
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      accessibilityElementsHidden={!label}
      style={[{ width: size, height: size }, flip ? { transform: [{ scaleX: -1 }] } : null, style]}
    />
  );
}
