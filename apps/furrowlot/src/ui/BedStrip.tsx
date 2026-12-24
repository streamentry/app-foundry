import { View } from 'react-native';
import { usePaint } from './theme.ts';

const FURROWS = [0.25, 0.5, 0.75] as const;

/**
 * A bed seen from above. Its width on screen is its length against the longest bed, so a 15 m bed is half a 30 m
 * one. The green part is its weight per metre against the best bed. Furrow lines run its whole length.
 * Decorative for screen readers: the row it sits in says the same in words.
 */
export function BedStrip({
  length,
  fill,
  height = 30,
}: {
  length: number;
  fill: number;
  height?: number;
}) {
  const p = usePaint();
  const width = `${Math.max(8, Math.round(length * 100))}%` as const;
  const filled = `${Math.round(Math.min(1, Math.max(0, fill)) * 100)}%` as const;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        borderWidth: 1.5,
        borderColor: p.soil,
        borderRadius: 3,
        backgroundColor: p.soilWash,
        overflow: 'hidden',
        flexDirection: 'row',
      }}
    >
      <View style={{ width: filled, backgroundColor: p.leaf }} />
      {FURROWS.map((at) => (
        <View
          key={at}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${at * 100}%`,
            height: 1,
            backgroundColor: p.soil,
            opacity: 0.45,
          }}
        />
      ))}
    </View>
  );
}
