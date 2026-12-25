import { View } from 'react-native';
import { useColors } from '../ui/look.ts';

const MOST = 5;
const HEIGHT = 34;

/** Yields of the last tests, oldest first, the newest in ink. A picture beside the figure, so it is not read out. */
export function Trend({ yields }: { yields: readonly number[] }) {
  const colors = useColors();
  const shown = yields.slice(0, MOST).reverse();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 38,
        height: HEIGHT,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
        gap: 3,
        borderBottomWidth: 2,
        borderBottomColor: colors.ink,
      }}
    >
      {shown.map((y, i) => (
        <View
          key={i}
          style={{
            width: 5,
            height: Math.max(2, Math.round((Math.min(1000, y) / 1000) * HEIGHT)),
            backgroundColor: i === shown.length - 1 ? colors.ink : colors.waste,
          }}
        />
      ))}
    </View>
  );
}
