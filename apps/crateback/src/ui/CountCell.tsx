import { Pressable, View } from 'react-native';
import type { Way } from '../domain/door.ts';
import { count } from '../domain/words.ts';
import { WAYS } from './Moves.tsx';
import { Mark, Say } from './Say.tsx';
import { CORNER, TOUCH, usePalette } from './theme.ts';

/**
 * One box of the door slip. The box adds one and a long press opens the pad. The corner under the arrow belongs to the
 * minus at every count: at zero it does nothing, so a second quick tap there can neither add nor take off. The minus
 * lies over the box as a sibling, not inside it, so a screen reader reaches both.
 */
export function CountCell({
  crate,
  way,
  value,
  canAdd = true,
  onBump,
  onPad,
}: {
  crate: string;
  way: Way;
  value: number;
  /** False for Out on a retired customer or type: a count can then only be taken down. */
  canAdd?: boolean;
  onBump: (by: 1 | -1) => void;
  onPad: () => void;
}) {
  const p = usePalette();
  const w = WAYS[way];
  const padOpens = canAdd || value > 0;
  const hint = canAdd
    ? 'Double tap to add one. Long press to type the count.'
    : 'Retired: returns only. Long press to lower the count.';
  return (
    <View style={{ flex: 1 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${crate}, ${w.word.toLowerCase()}, ${value}`}
        accessibilityHint={padOpens ? hint : 'Retired: returns only'}
        accessibilityState={{ disabled: !canAdd }}
        accessibilityActions={padOpens ? [{ name: 'longpress', label: 'Type the count' }] : []}
        onAccessibilityAction={(e) => {
          if (padOpens && e.nativeEvent.actionName === 'longpress') onPad();
        }}
        disabled={!padOpens}
        onPress={() => {
          if (canAdd) onBump(1);
        }}
        onLongPress={onPad}
        style={({ pressed }) => ({
          flexGrow: 1,
          minHeight: 92,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: CORNER,
          borderWidth: value > 0 ? 2 : 1,
          borderColor: value > 0 ? p[w.tone] : p.faint,
          backgroundColor: pressed && canAdd ? p.rule : p.stub,
          opacity: padOpens ? 1 : 0.45,
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Mark name={w.icon} size={16} tone={w.tone} />
          <Say kind="head" tone={w.tone}>
            {w.word}
          </Say>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingStart: TOUCH }}>
          <Say kind="stencil" tone={value > 0 ? 'ink' : 'faint'} style={{ flexShrink: 1 }}>
            {count(value)}
          </Say>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${crate}, ${w.word.toLowerCase()}, take one off`}
        accessibilityState={{ disabled: value === 0 }}
        // Stays a live target at zero, so that it always takes the touch and the box under it never does.
        onPress={() => {
          if (value > 0) onBump(-1);
        }}
        style={({ pressed }) => ({
          position: 'absolute',
          bottom: 0,
          start: 0,
          width: TOUCH + 4,
          height: TOUCH + 4,
          borderRadius: CORNER,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed && value > 0 ? p.rule : 'transparent',
        })}
      >
        <View style={{ opacity: value > 0 ? 1 : 0.35 }}>
          <Mark name="decrement" size={20} tone="ink" />
        </View>
      </Pressable>
    </View>
  );
}
