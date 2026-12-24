import { View } from 'react-native';
import { dayCount } from '../domain/words.ts';
import { Mark, Say } from './Say.tsx';
import { CORNER, usePalette } from './theme.ts';

/** Shown once the oldest crate is past the owner's limit. */
export function WaitChip({ days }: { days: number }) {
  const p = usePalette();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 5,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: CORNER,
        borderWidth: 1,
        borderColor: p.wait,
      }}
    >
      <Mark name="clock" size={14} tone="wait" />
      <Say kind="small" tone="wait" style={{ fontWeight: '700' }}>
        {dayCount(days)}
      </Say>
    </View>
  );
}
