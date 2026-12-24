import { memo } from 'react';
import { Pressable, View } from 'react-native';
import type { HoldingRow } from '../domain/ledger.ts';
import type { CrateType } from '../domain/types.ts';
import { crates, dayCount } from '../domain/words.ts';
import { Say } from './Say.tsx';
import { StackTally } from './Stack.tsx';
import { useLargeText, useMargins, usePalette } from './theme.ts';
import { WaitChip } from './WaitChip.tsx';

/** One customer on the round: who, how long, and what stands at their door. */
export const Stub = memo(function Stub({
  row,
  types,
  days,
  late,
  onOpen,
}: {
  row: HoldingRow;
  types: readonly CrateType[];
  /** Age of the oldest crate; null when nothing is held. */
  days: number | null;
  late: boolean;
  onOpen: (customerId: string) => void;
}) {
  const p = usePalette();
  const margins = useMargins();
  const large = useLargeText();
  const held = types.filter((t) => (row.byType[t.id] ?? 0) !== 0);
  const spoken = [
    row.name,
    row.retired ? 'retired' : '',
    held.length === 0
      ? 'holds nothing'
      : held.map((t) => `${t.name} ${row.byType[t.id] ?? 0}`).join(', '),
    days === null ? '' : `oldest out ${dayCount(days)}${late ? ', past your limit' : ''}`,
  ].filter((part) => part !== '');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken.join('. ')}
      accessibilityHint="Opens the door slip"
      onPress={() => onOpen(row.customerId)}
      style={({ pressed }) => ({
        ...margins,
        minHeight: 76,
        paddingVertical: 12,
        backgroundColor: pressed ? p.rule : p.stub,
        flexDirection: large ? 'column' : 'row',
        alignItems: large ? 'stretch' : 'center',
        gap: 12,
      })}
    >
      <View style={{ flex: large ? undefined : 1, gap: 5 }}>
        <Say kind="name">{row.name}</Say>
        {late && days !== null ? <WaitChip days={days} /> : null}
        {row.retired ? (
          <Say kind="small" tone="faint">
            Retired
          </Say>
        ) : null}
      </View>
      {held.length === 0 ? (
        <Say kind="small" tone="faint">
          {crates(0)}
        </Say>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: large ? 'flex-start' : 'flex-end',
            columnGap: 16,
            rowGap: 8,
            maxWidth: large ? '100%' : '62%',
          }}
        >
          {held.map((t) => (
            <StackTally key={t.id} name={t.name} held={row.byType[t.id] ?? 0} />
          ))}
        </View>
      )}
    </Pressable>
  );
});
