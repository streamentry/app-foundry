import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@foundry/icons';
import { formatLength, formatWeight } from '../src/domain/weight.ts';
import { go } from '../src/nav.ts';
import { useFarm } from '../src/store.ts';
import { ColumnHead, IconButton, Line, Sheet } from '../src/ui/kit.tsx';
import { sides, usePaint } from '../src/ui/theme.ts';
import { Text } from '../src/ui/type.tsx';
import { KINDS } from '../src/words.ts';

type Kind = 'bed' | 'crop' | 'container' | 'outlet';
interface Row {
  readonly id: string;
  readonly title: string;
  readonly note: string;
  readonly icon: IconName;
}

/** The four short lists everything else is chosen from. */
export default function SetupScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const { farm, settings } = useFarm();
  const live = <T extends { readonly retired: boolean }>(list: readonly T[]): readonly T[] =>
    list.filter((x) => !x.retired);
  const groups: readonly {
    kind: Kind;
    title: string;
    add: string;
    hint: string;
    rows: readonly Row[];
  }[] = [
    {
      kind: 'bed',
      title: 'Beds',
      add: 'Add bed',
      hint: 'Where crates come from.',
      rows: live(farm.beds).map((b) => ({
        id: b.id,
        title: b.name,
        note: formatLength(b.lengthCm, settings.length),
        icon: 'area',
      })),
    },
    {
      kind: 'crop',
      title: 'Crops',
      add: 'Add crop',
      hint: 'Each gets a three-letter code for the crate.',
      rows: live(farm.crops).map((c) => ({
        id: c.id,
        title: c.name,
        note: `Code ${c.code}`,
        icon: 'leaf',
      })),
    },
    {
      kind: 'container',
      title: 'Containers',
      add: 'Add container',
      hint: 'Their empty weight comes off the scale reading.',
      rows: live(farm.containers).map((c) => ({
        id: c.id,
        title: c.name,
        note: `${formatWeight(c.tareG, settings.weight)} empty`,
        icon: 'box',
      })),
    },
    {
      kind: 'outlet',
      title: 'Destinations',
      add: 'Add destination',
      hint: 'Markets, box schemes, kitchens, the compost heap.',
      rows: live(farm.outlets).map((o) => ({
        id: o.id,
        title: o.name,
        note: KINDS[o.kind].label,
        icon: KINDS[o.kind].icon,
      })),
    },
  ];
  return (
    <ScrollView
      style={{ backgroundColor: p.paper }}
      contentContainerStyle={{
        ...sides(inset),
        paddingTop: 8,
        paddingBottom: inset.bottom + 24,
        gap: 22,
      }}
    >
      {groups.map((g) => (
        <View key={g.kind} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <ColumnHead>{g.title}</ColumnHead>
            </View>
            <IconButton
              icon="add"
              label={g.add}
              onPress={() => go({ pathname: '/entry', params: { kind: g.kind } })}
            />
          </View>
          {g.rows.length === 0 ? (
            <Text style={{ color: p.faded, fontSize: 16 }}>{g.hint}</Text>
          ) : (
            <Sheet>
              {g.rows.map((r, i) => (
                <Line
                  key={r.id}
                  icon={r.icon}
                  title={r.title}
                  note={r.note}
                  onPress={() => go({ pathname: '/entry', params: { kind: g.kind, id: r.id } })}
                  spoken={`${r.title}, ${r.note}, edit`}
                  last={i === g.rows.length - 1}
                />
              ))}
            </Sheet>
          )}
        </View>
      ))}
    </ScrollView>
  );
}
