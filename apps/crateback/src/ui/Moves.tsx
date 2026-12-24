import { View } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { Way } from '../domain/door.ts';
import { count } from '../domain/words.ts';
import { Mark, Say, type Tone } from './Say.tsx';

/** The two directions and the loss: always a symbol, a word and a colour together. */
export const WAYS: Record<
  Way,
  { readonly icon: IconName; readonly word: string; readonly tone: Tone }
> = {
  out: { icon: 'outbound', word: 'Out', tone: 'out' },
  back: { icon: 'inbound', word: 'Back', tone: 'back' },
  lost: { icon: 'void', word: 'Lost', tone: 'faint' },
};

export function Move({ way, n, struck = false }: { way: Way; n: number; struck?: boolean }) {
  const w = WAYS[way];
  const tone = struck ? 'faint' : w.tone;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Mark name={w.icon} size={14} tone={tone} />
      <Say kind="head" tone={tone}>
        {w.word}
      </Say>
      <Say
        kind="count"
        tone={struck ? 'faint' : 'ink'}
        style={struck ? { textDecorationLine: 'line-through' } : null}
      >
        {count(n)}
      </Say>
    </View>
  );
}

export const spokenMoves = (l: {
  readonly out: number;
  readonly back: number;
  readonly lost: number;
}): string =>
  (['out', 'back', 'lost'] as const)
    .filter((way) => l[way] > 0)
    .map((way) => `${WAYS[way].word.toLowerCase()} ${l[way]}`)
    .join(', ');
