import { I18nManager, View, type ColorValue } from 'react-native';

export interface Pt { readonly x: number; readonly y: number }

/**
 * A straight line between two points, drawn as a thin rotated View. Positions are distances from the
 * leading edge and the top, so the same maths holds in right-to-left layouts; only the angle flips.
 */
export function Segment({ from, to, color, width = 3, opacity = 1 }: { from: Pt; to: Pt; color: ColorValue; width?: number; opacity?: number }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute', width: length, height: width, borderRadius: width / 2, backgroundColor: color, opacity,
        start: (from.x + to.x) / 2 - length / 2, top: (from.y + to.y) / 2 - width / 2,
        transform: [{ rotate: `${I18nManager.isRTL ? -angle : angle}deg` }],
      }}
    />
  );
}

/** A vertical dashed line made of short dashes, used for medication markers. */
export function DashedLine({ x, top, height, color }: { x: number; top: number; height: number; color: ColorValue }) {
  const count = Math.max(1, Math.floor(height / 8));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', start: x - 0.75, top, height, width: 1.5 }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ position: 'absolute', top: i * 8, height: 4, width: 1.5, backgroundColor: color }} />
      ))}
    </View>
  );
}
