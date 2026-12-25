import { View } from 'react-native';
import type { Timeline } from '../domain/timeline.ts';
import { isAct, type House } from '../domain/types.ts';
import { useGel, useInk } from './look.ts';

/** The whole programme as one thin line: acts in their gel, changes as gaps, breaks as a rule. */
export function Strip({
  timeline,
  house,
  height = 22,
}: {
  timeline: Timeline;
  house: House;
  height?: number;
}) {
  const ink = useInk();
  const gel = useGel(house);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', height, alignItems: 'center', overflow: 'hidden' }}
    >
      {timeline.rows.map(({ item, change, seconds }) => (
        <View
          key={item.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flexGrow: change.seconds + seconds,
            flexBasis: 0,
            height,
          }}
        >
          <View style={{ flexGrow: change.seconds, flexBasis: 0 }} />
          <View
            style={{
              flexGrow: Math.max(1, seconds),
              flexBasis: 0,
              height: isAct(item) ? height : 2,
              borderEndWidth: isAct(item) ? 1 : 0,
              borderEndColor: ink.page,
              backgroundColor: isAct(item) ? gel(item.setupId) : ink.pencil,
            }}
          />
        </View>
      ))}
    </View>
  );
}
