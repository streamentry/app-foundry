import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useKept } from '../src/keep/store.ts';
import { change } from '../src/phone/act.ts';
import { Dial, Write } from '../src/ui/fields.tsx';
import { Cloth } from '../src/ui/Flag.tsx';
import { MainButton, Row, SideButton } from '../src/ui/press.tsx';
import { Icon } from '@foundry/icons';
import { useLook } from '../src/ui/look.ts';
import { Group, NotHere, Sheet } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { useToday } from '../src/ui/useToday.ts';
import { useUnsaved } from '../src/ui/useUnsaved.ts';
import { editStation, HIGHEST_NUMBER, LIMITS, removeStation } from '../src/yard/change.ts';
import { ago } from '../src/yard/day.ts';
import { many } from '../src/yard/say.ts';
import type { Station, Yard } from '../src/yard/types.ts';

export default function StationPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const station = useKept().yard.stations.find((s) => s.id === id);
  return station === undefined ? <NotHere /> : <StationForm key={station.id} station={station} />;
}

function StationForm({ station }: { station: Station }) {
  const look = useLook();
  const today = useToday();
  const { yard } = useKept();
  const [no, setNo] = useState(station.no);
  const [name, setName] = useState(station.name);
  const [waters, setWaters] = useState(station.waters);
  const [runtime, setRuntime] = useState(station.runtime);
  const taken = new Set(yard.stations.filter((s) => s.id !== station.id).map((s) => s.no));
  /** The next free number in one direction. */
  const free = (step: 1 | -1): number | undefined => {
    for (let n = no + step; n >= 1 && n <= HIGHEST_NUMBER; n += step) if (!taken.has(n)) return n;
    return undefined;
  };
  const [less, more] = [free(-1), free(1)];
  const same =
    no === station.no &&
    name === station.name &&
    waters === station.waters &&
    runtime === station.runtime;
  const letGo = useUnsaved(!same);
  const once = useOnce();
  /** Saves or deletes, and leaves when that worked. */
  const out = (next: (yard: Yard) => Yard): void =>
    once(() => {
      if (!change(next)) return false;
      letGo();
      router.back();
      return true;
    });
  const heads = yard.heads.filter((h) => h.station === station.id);
  const repairs = yard.repairs.filter(
    (r) =>
      (r.about.kind === 'station' && r.about.id === station.id) ||
      heads.some((h) => r.about.kind === 'head' && r.about.id === h.id),
  );
  const remove = (): void =>
    Alert.alert(
      `Delete station ${station.no}?`,
      `${many(heads.length, 'flag')} and ${many(repairs.length, 'repair')} go with it. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            out((y) => removeStation(y, station.id));
          },
        },
      ],
    );
  return (
    <Sheet
      foot={
        <MainButton
          icon="save"
          label="Save station"
          onPress={() => {
            out((y) => editStation(y, station.id, { no, name, waters, runtime }));
          }}
        />
      }
    >
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Cloth no={no} size={92} />
        <Dial
          name="Number on the controller"
          words={String(no)}
          onLess={less === undefined ? undefined : () => setNo(less)}
          onMore={more === undefined ? undefined : () => setNo(more)}
        />
        <Type cut="small" hue="soft">
          Number on the controller
        </Type>
      </View>
      <View style={{ gap: 14 }}>
        <Write
          name="Name"
          value={name}
          onChangeText={setName}
          maxLength={LIMITS.name}
          placeholder="Hedge"
        />
        <Write
          name="Waters"
          value={waters}
          onChangeText={setWaters}
          maxLength={LIMITS.line}
          placeholder="Hedge and roses"
        />
        <Write
          name="Run time, as you set it"
          value={runtime}
          onChangeText={setRuntime}
          maxLength={LIMITS.line}
          placeholder="12 min, Mon and Thu"
        />
      </View>
      <Group>
        <Row
          lead={<Icon name="walk" size={22} color={look.press} />}
          title={
            station.walkedOn === null ? 'Never walked' : `Walked ${ago(station.walkedOn, today)}`
          }
          under={many(heads.length, 'flag')}
        />
        <Row
          lead={<Icon name="wrench" size={22} color={look.press} />}
          title="Log repair"
          under={many(repairs.length, 'repair')}
          onPress={() =>
            router.push({ pathname: '/fix', params: { kind: 'station', id: station.id } })
          }
        />
      </Group>
      <SideButton icon="delete" label="Delete station" hue="alarm" onPress={remove} />
    </Sheet>
  );
}
