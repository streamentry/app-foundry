import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@foundry/icons';
import { act } from '../src/act.ts';
import { restoreBed, restoreContainer, restoreCrop, restoreOutlet } from '../src/domain/farm.ts';
import type { Farm } from '../src/domain/types.ts';
import { formatLength, formatWeight } from '../src/domain/weight.ts';
import { go } from '../src/nav.ts';
import { useFarm } from '../src/store.ts';
import { ColumnHead, Hint, IconButton, Line, QuietAction, Sheet } from '../src/ui/kit.tsx';
import { sides, usePaint } from '../src/ui/theme.ts';
import { Text } from '../src/ui/type.tsx';
import { KINDS } from '../src/words.ts';

type Kind = 'bed' | 'crop' | 'container' | 'outlet';
interface Row {
  readonly id: string;
  readonly title: string;
  readonly note: string;
  readonly icon: IconName;
  readonly retired: boolean;
}
interface Group {
  readonly kind: Kind;
  readonly title: string;
  readonly add: string;
  readonly hint: string;
  readonly icon: IconName;
  readonly restore: (farm: Farm, id: string) => Farm;
  readonly rows: readonly Row[];
}

/** The four short lists everything else is chosen from, and below them what was deleted but is still in records. */
export default function SetupScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const { farm, settings } = useFarm();
  const groups: readonly Group[] = [
    {
      kind: 'bed',
      title: 'Beds',
      add: 'Add bed',
      hint: 'Where crates come from.',
      icon: 'area',
      restore: restoreBed,
      rows: farm.beds.map((b) => ({
        id: b.id,
        title: b.name,
        note: formatLength(b.lengthCm, settings.length),
        icon: 'area',
        retired: b.retired,
      })),
    },
    {
      kind: 'crop',
      title: 'Crops',
      add: 'Add crop',
      hint: 'Each gets a three-letter code.',
      icon: 'leaf',
      restore: restoreCrop,
      rows: farm.crops.map((c) => ({
        id: c.id,
        title: c.name,
        note: `Code ${c.code}`,
        icon: 'leaf',
        retired: c.retired,
      })),
    },
    {
      kind: 'container',
      title: 'Containers',
      add: 'Add container',
      hint: 'Their empty weight comes off the scale.',
      icon: 'box',
      restore: restoreContainer,
      rows: farm.containers.map((c) => ({
        id: c.id,
        title: c.name,
        note: `${formatWeight(c.tareG, settings.weight)} empty`,
        icon: 'box',
        retired: c.retired,
      })),
    },
    {
      kind: 'outlet',
      title: 'Destinations',
      add: 'Add destination',
      hint: 'Markets, kitchens, the compost heap.',
      icon: 'truck',
      restore: restoreOutlet,
      rows: farm.outlets.map((o) => ({
        id: o.id,
        title: o.name,
        note: KINDS[o.kind].label,
        icon: KINDS[o.kind].icon,
        retired: o.retired,
      })),
    },
  ];
  const deleted = groups.flatMap((g) => g.rows.filter((r) => r.retired).map((r) => ({ g, r })));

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
      {groups.map((g) => {
        const live = g.rows.filter((r) => !r.retired);
        const add = (): void => go({ pathname: '/entry', params: { kind: g.kind } });
        return (
          <View key={g.kind} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
              <View style={{ flex: 1 }}>
                <ColumnHead>{g.title}</ColumnHead>
              </View>
              {live.length > 0 ? <IconButton icon="add" label={g.add} onPress={add} /> : null}
            </View>
            {live.length === 0 ? (
              <Hint icon={g.icon} action={<QuietAction label={g.add} icon="add" onPress={add} />}>
                {g.hint}
              </Hint>
            ) : (
              <Sheet>
                {live.map((r, i) => (
                  <Line
                    key={r.id}
                    icon={r.icon}
                    title={r.title}
                    note={r.note}
                    onPress={() => go({ pathname: '/entry', params: { kind: g.kind, id: r.id } })}
                    spoken={`${r.title}, ${r.note}, edit`}
                    last={i === live.length - 1}
                  />
                ))}
              </Sheet>
            )}
          </View>
        );
      })}
      {deleted.length > 0 ? (
        <View style={{ gap: 6 }}>
          <ColumnHead>Deleted, still in records</ColumnHead>
          <Sheet>
            {deleted.map(({ g, r }, i) => (
              <Line
                key={`${g.kind}-${r.id}`}
                icon={r.icon}
                title={r.title}
                note={r.note}
                end={
                  <IconButton
                    icon="restore"
                    label={`Restore ${r.title}`}
                    onPress={() => {
                      act((f) => g.restore(f, r.id));
                    }}
                  />
                }
                last={i === deleted.length - 1}
              />
            ))}
          </Sheet>
          <Text style={{ color: p.faded, fontSize: 14 }}>
            Restore one to offer it for new crates again.
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}
