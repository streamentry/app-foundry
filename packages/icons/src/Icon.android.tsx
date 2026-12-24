import { useEffect, useState } from 'react';
import { I18nManager, Text, View } from 'react-native';
import { isLoaded, loadAsync } from 'expo-font';
import regular from 'expo-symbols/androidWeights/regular';
import { GLYPHS } from './glyphs';
import type { IconProps } from './props';
import { ICONS, type IconName } from './registry';

/** Symbols that point along the reading direction. SF Symbols flip on their own in right-to-left layouts; these do not. */
const DIRECTIONAL: ReadonlySet<IconName> = new Set<IconName>([
  'chevronRight',
  'chevronLeft',
  'undo',
  'skip',
  'becomes',
]);

function useSymbolFont(): boolean {
  const [loaded, setLoaded] = useState(() => isLoaded(regular.name));
  useEffect(() => {
    if (loaded) return;
    let mounted = true;
    loadAsync({ [regular.name]: regular.font }).then(
      () => {
        if (mounted) setLoaded(true);
      },
      () => undefined, // The box stays empty, as with expo-symbols; every icon has a label beside it or for screen readers.
    );
    return () => {
      mounted = false;
    };
  }, [loaded]);
  return loaded;
}

/**
 * A Material Symbol. `SymbolView` draws it as text that grows with the system's text size inside a box that does not, so at
 * large sizes every icon was cut off. This draws the same font at a fixed size, like SF Symbols on iOS.
 */
export function Icon({ name, size = 22, color, label, style }: IconProps) {
  const loaded = useSymbolFont();
  const flip = DIRECTIONAL.has(name) && I18nManager.isRTL;
  return (
    <View
      collapsable={false}
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={[{ width: size, height: size }, flip ? { transform: [{ scaleX: -1 }] } : null, style]}
    >
      {loaded ? (
        <Text
          aria-hidden
          allowFontScaling={false}
          style={{ fontFamily: regular.name, color, fontSize: size, lineHeight: size }}
        >
          {String.fromCodePoint(GLYPHS[ICONS[name].android] ?? 0x20)}
        </Text>
      ) : null}
    </View>
  );
}
