import { memo } from 'react';
import { View } from 'react-native';
import type { Stop } from '../domain/types.ts';
import { plainDay } from '../domain/words.ts';
import { IconButton } from './controls.tsx';
import { Move, spokenMoves } from './Moves.tsx';
import { Mark, Say } from './Say.tsx';
import { useMargins, usePalette } from './theme.ts';

const WAYS = ['out', 'back', 'lost'] as const;

/** One stop in the customer's docket. A voided one stays where it was, struck through. */
export const DocketLine = memo(function DocketLine({
  stop,
  nameOf,
  onVoid,
  onShare,
}: {
  stop: Stop;
  nameOf: (typeId: string) => string;
  onVoid: (stop: Stop) => void;
  onShare: (stop: Stop) => void;
}) {
  const p = usePalette();
  const margins = useMargins();
  const voided = stop.voidedAt !== null;
  const day = plainDay(stop.day);
  const struck = voided ? ({ textDecorationLine: 'line-through' } as const) : null;
  const spoken = [
    `${voided ? 'Voided stop, ' : ''}${day}`,
    ...stop.lines.map((l) => `${nameOf(l.typeId)} ${spokenMoves(l)}`),
    stop.note,
  ].filter((part) => part !== '');
  return (
    <View
      style={{
        ...margins,
        flexDirection: 'row',
        gap: 8,
        paddingVertical: 10,
        backgroundColor: p.stub,
      }}
    >
      <View
        accessible
        accessibilityLabel={spoken.join('. ')}
        style={{ flex: 1, gap: 4, justifyContent: 'center' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Say kind="small" tone="faint" style={struck}>
            {day}
          </Say>
          {voided ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Mark name="void" size={12} tone="faint" />
              <Say kind="head" tone="faint">
                Voided
              </Say>
            </View>
          ) : null}
        </View>
        {stop.lines.map((l) => (
          <View
            key={l.id}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 14,
              rowGap: 2,
            }}
          >
            <Say tone={voided ? 'faint' : 'ink'} style={[{ fontWeight: '600' }, struck]}>
              {nameOf(l.typeId)}
            </Say>
            {WAYS.filter((way) => l[way] > 0).map((way) => (
              <Move key={way} way={way} n={l[way]} struck={voided} />
            ))}
          </View>
        ))}
        {stop.note === '' ? null : (
          <Say kind="small" tone="faint" style={struck}>
            {stop.note}
          </Say>
        )}
      </View>
      {voided ? null : (
        <View style={{ flexDirection: 'row' }}>
          <IconButton
            icon="share"
            tone="faint"
            label={`Share the slip of ${day}`}
            onPress={() => onShare(stop)}
          />
          <IconButton
            icon="void"
            tone="faint"
            label={`Void the stop of ${day}`}
            onPress={() => onVoid(stop)}
          />
        </View>
      )}
    </View>
  );
});
