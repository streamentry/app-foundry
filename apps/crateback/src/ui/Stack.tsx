import { View } from 'react-native';
import { count } from '../domain/words.ts';
import { Say } from './Say.tsx';
import { usePalette } from './theme.ts';

const PER_BAR = 5;
const MOST_BARS = 6;

/** Crates as they stand by the door: one bar for every five, six bars at most, with the count beside them. */
export function StackTally({ name, held }: { name: string; held: number }) {
  const p = usePalette();
  const bars = Math.min(MOST_BARS, Math.ceil(Math.max(0, held) / PER_BAR));
  return (
    <View accessible={false} style={{ alignItems: 'center', maxWidth: 132 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
        <View style={{ gap: 2, justifyContent: 'flex-end', minHeight: MOST_BARS * 5 - 2 }}>
          {Array.from({ length: bars }, (_, i) => (
            <View key={i} style={{ width: 18, height: 3, backgroundColor: p.out }} />
          ))}
        </View>
        <Say kind="count" style={{ flexShrink: 1 }}>
          {count(held)}
        </Say>
      </View>
      <Say kind="small" tone="faint" numberOfLines={2} style={{ textAlign: 'center' }}>
        {name}
      </Say>
    </View>
  );
}
