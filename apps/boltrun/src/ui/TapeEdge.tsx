import { useState } from 'react';
import { Text, View } from 'react-native';
import { METRE, YARD, type Ruler } from '../core/grain.ts';
import { TAPE_FACE, useColors } from './looks.ts';

/** A tape along the top of the worksheet, as long as the order. Only a picture: the length stands below it in figures. */
export function TapeEdge({ length, ruler }: { readonly length: number; readonly ruler: Ruler }) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const [unit, parts] = ruler === 'inch' ? [YARD, 4] : [METRE, 5];
  const shown = Math.max(length, 2 * unit);
  const units = shown / unit;
  const step = units <= 14 ? 1 / parts : Math.ceil(units / 30);
  const label = Math.max(1, Math.ceil(units / 12));
  const ticks =
    width > 0 ? Array.from({ length: Math.floor(units / step) + 1 }, (_, i) => i * step) : [];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: 30, direction: 'ltr', overflow: 'hidden', backgroundColor: colors.tape }}
    >
      {ticks.map((n) => {
        const round = Number.isInteger(n);
        const left = (n / units) * width;
        return (
          <View key={n} style={{ position: 'absolute', left, top: 0 }}>
            <View style={{ width: 1, height: round ? 14 : 7, backgroundColor: colors.ontape }} />
            {round && n > 0 && n % label === 0 ? (
              <Text
                maxFontSizeMultiplier={1.2}
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 4,
                  fontFamily: TAPE_FACE,
                  fontSize: 12,
                  color: colors.ontape,
                }}
              >
                {n}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
