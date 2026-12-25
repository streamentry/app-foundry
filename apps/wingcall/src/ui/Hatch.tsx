import { View } from 'react-native';
import { useInk } from './look.ts';

const STROKES = Array.from({ length: 48 }, (_, i) => i);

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
        gap: 9,
      }}
    >
      {STROKES.map((i) => (
        <View
          key={i}
          style={{
            width: 2,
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
