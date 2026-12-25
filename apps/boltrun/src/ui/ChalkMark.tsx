import { View, type ViewStyle } from 'react-native';
import type { Part } from '../core/job.ts';

/**
 * The marks a cutter chalks on a piece, one per part of the furniture, so that no part is told by its tint alone. Plain
 * shapes on a field of ten by ten: [left, top, width, height, turned by].
 */
type Stroke = readonly [x: number, y: number, w: number, h: number, turn?: number];
const STROKES: Readonly<Record<Exclude<Part, 'seat' | 'band'>, readonly Stroke[]>> = {
  back: [[4.2, 1, 1.6, 8]],
  arm: [
    [2.4, 1, 1.6, 8],
    [6, 1, 1.6, 8],
  ],
  cushion: [
    [4.2, 0.6, 1.6, 8.8, 45],
    [4.2, 0.6, 1.6, 8.8, -45],
  ],
  wing: [
    [1, 7.4, 8, 1.6],
    [1, 1, 1.6, 8],
  ],
  other: [[3.4, 3.4, 3.2, 3.2]],
};

export function ChalkMark({
  part,
  size = 16,
  color,
}: {
  part: Part;
  size?: number;
  color: string;
}) {
  const u = size / 10;
  const field: ViewStyle = { width: size, height: size, direction: 'ltr' };
  if (part === 'seat')
    return (
      <View style={[field, { borderRadius: size / 2, borderWidth: 1.6 * u, borderColor: color }]} />
    );
  if (part === 'band')
    return (
      <View style={[field, { padding: 1.8 * u }]}>
        <View
          style={{
            flex: 1,
            borderWidth: 1.5 * u,
            borderColor: color,
            transform: [{ rotate: '45deg' }],
          }}
        />
      </View>
    );
  return (
    <View style={field}>
      {STROKES[part].map(([x, y, w, h, turn = 0], i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: x * u,
            top: y * u,
            width: w * u,
            height: h * u,
            backgroundColor: color,
            transform: [{ rotate: `${turn}deg` }],
          }}
        />
      ))}
    </View>
  );
}
