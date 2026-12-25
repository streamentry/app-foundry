import { memo } from 'react';
import { View } from 'react-native';
import { keyOf } from '../model/board.ts';
import type { Face } from '../model/types.ts';
import { useColors } from '../ui/look.ts';

/** A face drawn small: dark where a serial is, an outline where one is missing, nothing where no module belongs. */
export const MiniRoof = memo(function MiniRoof({
  face,
  box,
  at,
}: {
  readonly face: Face;
  /** The square it has to fit in. */
  readonly box: number;
  /** The key of a place to point out. */
  readonly at?: string;
}) {
  const p = useColors();
  const upright = face.lay === 'portrait' ? 1.5 : 1 / 1.5;
  const gap = box > 100 ? 2 : 1;
  const width = Math.min(
    (box - gap * (face.cols - 1)) / face.cols,
    (box - gap * (face.rows - 1)) / face.rows / upright,
    box / 4,
  );
  const pane = { width, height: width * upright };
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ gap, direction: 'ltr' }}
    >
      {Array.from({ length: face.rows }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row', gap }}>
          {face.spots.slice(row * face.cols, (row + 1) * face.cols).map((spot, col) => {
            const here = at === keyOf(face.id, { row, col });
            const full = spot.serial !== '';
            return (
              <View
                key={col}
                style={[
                  pane,
                  {
                    borderRadius: 1,
                    backgroundColor: here ? p.chalk : full ? p.glass : 'transparent',
                  },
                  spot.off || full || here ? null : { borderWidth: 1, borderColor: p.soft },
                ]}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
});
