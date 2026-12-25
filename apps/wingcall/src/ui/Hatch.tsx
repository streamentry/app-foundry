import { View } from 'react-native';
import { WIDEST, useInk } from './look.ts';

const THICK = 2;
const APART = 9;
/** Enough to cross the widest page, and a few more because they lean. */
const STROKES = Array.from({ length: Math.ceil(WIDEST / (THICK + APART)) + 4 }, (_, i) => i);

/** Slanted strokes: minutes in which nobody plays. */
export function Hatch({ late = false }: { late?: boolean }) {
  const ink = useInk();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        start: 0,
        end: 0,
        overflow: 'hidden',
        flexDirection: 'row',
        gap: APART,
      }}
    >
      {STROKES.map((i) => (
        <View
          key={i}
          style={{
            width: THICK,
            height: '300%',
            top: '-100%',
            backgroundColor: late ? ink.late : ink.line,
            transform: [{ rotate: '35deg' }],
          }}
        />
      ))}
    </View>
  );
}
