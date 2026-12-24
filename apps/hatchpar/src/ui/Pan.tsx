import { View } from 'react-native';
import { useInk } from './theme.ts';

/**
 * A hotel pan from the side, filled to scale: steel is on hand, orange is still to make, green is made.
 * Decorative: the same amounts are always written next to it.
 */
export function Pan({ have, make, suggested = 0, done, height = 76 }: { have: number; make: number; suggested?: number; done: boolean; height?: number }) {
  const p = useInk();
  const full = Math.max(have + make, have + suggested, 1);
  const gap = full - have - make;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: p.steel }} />
      <View style={{ flex: 1, marginHorizontal: 8, borderWidth: 2, borderTopWidth: 0, borderColor: p.steel, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, overflow: 'hidden' }}>
        {gap > 0 ? <View style={{ flex: gap / full }} /> : null}
        {make > 0 ? <View style={{ flex: make / full, backgroundColor: done ? p.ready : p.heatWash, borderTopWidth: 3, borderColor: done ? p.ready : p.heat }} /> : null}
        {have > 0 ? <View style={{ flex: have / full, backgroundColor: p.steel }} /> : null}
      </View>
    </View>
  );
}
