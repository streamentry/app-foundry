import { View } from 'react-native';
import { router, Stack } from 'expo-router';
import { fleet, type FleetRow } from '../src/domain/ledger.ts';
import { count, crates } from '../src/domain/words.ts';
import { useBook } from '../src/store.ts';
import { Blank } from '../src/ui/Blank.tsx';
import { IconButton, PlainButton, StampButton } from '../src/ui/controls.tsx';
import { Perforation, ScrollSheet } from '../src/ui/Paper.tsx';
import { Mark, Say, type Tone } from '../src/ui/Say.tsx';
import { usePalette } from '../src/ui/theme.ts';
import type { IconName } from '@foundry/icons';

type Part = {
  readonly word: string;
  readonly n: number;
  readonly tone: Tone;
  readonly icon: IconName;
};

const partsOf = (row: FleetRow): readonly Part[] => [
  ...(row.yard === null
    ? []
    : [{ word: 'In the yard', n: row.yard, tone: 'back', icon: 'home' } as const]),
  { word: 'Out', n: row.out, tone: 'out', icon: 'outbound' },
  { word: 'Lost', n: row.lost, tone: 'faint', icon: 'void' },
];

export default function Yard() {
  const { book } = useBook();
  const rows = fleet(book).filter((r) => !r.retired || r.out !== 0 || r.lost !== 0 || r.over !== 0);
  if (rows.length === 0) {
    return (
      <ScrollSheet>
        <Blank
          icon="box"
          line="Nothing to count yet"
          hint="Name what goes out: milk crate, bread tray, keg."
        >
          <StampButton
            label="Add crate type"
            icon="add"
            onPress={() => router.push('/type-edit')}
          />
        </Blank>
      </ScrollSheet>
    );
  }
  return (
    <ScrollSheet>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="edit"
              label="Edit crate types"
              onPress={() => router.push('/types')}
            />
          ),
        }}
      />
      {rows.map((row, i) => (
        <View key={row.typeId} style={{ gap: 24 }}>
          {i > 0 ? <Perforation /> : null}
          <YardRow row={row} />
        </View>
      ))}
    </ScrollSheet>
  );
}

function YardRow({ row }: { row: FleetRow }) {
  const p = usePalette();
  const parts = partsOf(row);
  const short = row.yard !== null && row.yard < 0;
  const edit = (): void => router.push({ pathname: '/type-edit', params: { id: row.typeId } });
  return (
    <View style={{ gap: 10 }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          columnGap: 12,
        }}
      >
        <Say kind="name">{row.name}</Say>
        {row.owned === null ? null : <Say tone="faint">{count(row.owned)} owned</Say>}
      </View>
      <View
        accessible={false}
        style={{ flexDirection: 'row', gap: 2, height: 22, backgroundColor: p.stub }}
      >
        {parts
          .filter((part) => part.n > 0)
          .map((part) => (
            <View
              key={part.word}
              style={{ flexGrow: part.n, flexBasis: 0, minWidth: 4, backgroundColor: p[part.tone] }}
            />
          ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 8 }}>
        {parts.map((part) => (
          <View
            key={part.word}
            accessible
            accessibilityLabel={`${part.word}: ${part.n}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
          >
            <Mark name={part.icon} size={14} tone={part.tone} />
            <Say kind="head" tone={part.tone}>
              {part.word}
            </Say>
            <Say kind="count">{count(part.n)}</Say>
          </View>
        ))}
      </View>
      {row.owned === null ? (
        <View style={{ alignItems: 'flex-start' }}>
          <PlainButton
            label="Set owned count"
            icon="number"
            spoken={`Set how many of ${row.name} you own`}
            onPress={edit}
          />
        </View>
      ) : null}
      {row.over > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Mark name="inbound" size={16} tone="back" />
          <Say kind="small" tone="faint" style={{ flex: 1 }}>
            {crates(row.over)} came back beyond what the book says went out.
          </Say>
        </View>
      ) : null}
      {short ? (
        <View style={{ gap: 8, alignItems: 'flex-start' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Mark name="warning" size={16} tone="wait" />
            <Say kind="small" tone="wait" style={{ flexShrink: 1 }}>
              More out and lost than you own. The owned count is too low.
            </Say>
          </View>
          <PlainButton
            label="Fix owned count"
            icon="edit"
            spoken={`Fix how many of ${row.name} you own`}
            onPress={edit}
          />
        </View>
      ) : null}
    </View>
  );
}
