import { View } from 'react-native';
import { limitStep } from '../domain/settings.ts';
import { count, dayCount } from '../domain/words.ts';
import { IconButton } from './controls.tsx';
import { Mark, Say } from './Say.tsx';
import { CORNER, usePalette } from './theme.ts';

/** The waiting limit, drawn as the chip it puts on the round, between a shorter and a longer step. */
export function LimitStepper({
  days,
  onChange,
}: {
  days: number;
  onChange: (days: number) => void;
}) {
  const p = usePalette();
  const less = limitStep(days, -1);
  const more = limitStep(days, 1);
  const go = (to: number | null): void => {
    if (to !== null) onChange(to);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <IconButton
        icon="decrement"
        label={less === null ? 'Shortest limit' : `Shorten to ${dayCount(less)}`}
        disabled={less === null}
        onPress={() => go(less)}
      />
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Waiting limit"
        accessibilityValue={{ text: dayCount(days) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => go(e.nativeEvent.actionName === 'increment' ? more : less)}
        style={{
          flex: 1,
          minHeight: 64,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          borderWidth: 1,
          borderColor: p.wait,
          borderRadius: CORNER,
          backgroundColor: p.stub,
        }}
      >
        <Mark name="clock" size={22} tone="wait" />
        <Say kind="stencil" tone="wait">
          {count(days)}
        </Say>
        <Say kind="head" tone="wait">
          Days out
        </Say>
      </View>
      <IconButton
        icon="increment"
        label={more === null ? 'Longest limit' : `Lengthen to ${dayCount(more)}`}
        disabled={more === null}
        onPress={() => go(more)}
      />
    </View>
  );
}
