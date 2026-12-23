import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { IconProps } from './props';
import { ICONS } from './registry';

/** A native platform symbol: SF Symbols on iOS, Material Symbols on Android (`Icon.android.tsx`). */
export function Icon({ name, size = 22, color, weight = 'regular', label, style }: IconProps) {
  return (
    <SymbolView
      name={ICONS[name].ios as SymbolViewProps['name']}
      size={size}
      tintColor={color}
      weight={weight}
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      style={[{ width: size, height: size }, style]}
    />
  );
}
