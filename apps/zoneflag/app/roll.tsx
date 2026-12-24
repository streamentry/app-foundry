import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKept } from '../src/keep/store.ts';
import { Cloth, PartPlate } from '../src/ui/Flag.tsx';
import { EDGE, useLook, WIDEST } from '../src/ui/look.ts';
import { MainButton, PickChip, Row } from '../src/ui/press.tsx';
import { Blank } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { useToday } from '../src/ui/useToday.ts';
import { ago } from '../src/yard/day.ts';
import { rollCall, type RollLine } from '../src/yard/roll.ts';
import { capital, HEAD_WORDS, many, partTitle, TROUBLE_WORDS, viewName } from '../src/yard/say.ts';
import type { Trouble } from '../src/yard/types.ts';

const toFlag = (id: string) => () => router.push({ pathname: '/flag', params: { id } });

/** Every flag in words. The way round the picture for screen readers, and for people who like lists. */
export default function RollCall() {
  const look = useLook();
  const today = useToday();
  const inset = useSafeAreaInsets();
  const { yard } = useKept();
  const [hurt, setHurt] = useState(false);
  const lines = useMemo(() => rollCall(yard, hurt), [yard, hurt]);

  const where = (view: string | null, trouble: Trouble | null): string =>
    [
      view === null ? 'Not on a picture' : viewName(yard, view),
      trouble === null ? '' : `${TROUBLE_WORDS[trouble.what]}, marked ${ago(trouble.since, today)}`,
    ]
      .filter((w) => w !== '')
      .join(', ');
  const draw = (line: RollLine) => {
    if (line.is === 'title')
      return (
        <Type cut="name" style={{ padding: 14, paddingTop: 26 }}>
          {line.words}
        </Type>
      );
    if (line.is === 'station') {
      const { id, no, name, walkedOn } = line.station;
      return (
        <Row
          style={{ marginTop: 14, borderTopWidth: 1, borderColor: look.line }}
          lead={<Cloth no={no} size={34} />}
          title={name === '' ? `Station ${no}` : name}
          say={`Station ${no}, ${name}, ${many(line.heads, 'flag')}`}
          under={`${many(line.heads, 'flag')}, ${walkedOn === null ? 'never walked' : `walked ${ago(walkedOn, today)}`}`}
          onPress={() => router.push({ pathname: '/station', params: { id } })}
        />
      );
    }
    const one = line.is === 'head' ? line.head : line.part;
    const no = yard.stations.find((s) => line.is === 'head' && s.id === line.head.station)?.no;
    return (
      <Row
        lead={
          line.is === 'head' ? (
            <Cloth no={no ?? 0} size={22} />
          ) : (
            <PartPlate part={line.part.part} size={30} />
          )
        }
        title={
          line.is === 'head'
            ? line.head.head === null
              ? 'Head'
              : capital(HEAD_WORDS[line.head.head])
            : partTitle(line.part)
        }
        under={where(one.at?.view ?? null, one.trouble)}
        hurt={one.trouble !== null}
        say={line.say}
        onPress={toFlag(line.id)}
      />
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: look.ground, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: WIDEST }}>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: EDGE, paddingVertical: 8 }}>
          <PickChip label="All" chosen={!hurt} onPress={() => setHurt(false)} />
          <PickChip
            label="Open problems"
            icon="warning"
            chosen={hurt}
            onPress={() => setHurt(true)}
          />
        </View>
        <FlashList
          data={lines}
          keyExtractor={(line) => line.id}
          getItemType={(line) => line.is}
          renderItem={({ item }) => draw(item)}
          contentContainerStyle={{ paddingBottom: 24 + inset.bottom }}
          ListEmptyComponent={
            hurt ? (
              <Blank icon="done" title="Nothing open" hint="No flag has a problem marked on it." />
            ) : (
              <Blank icon="flag" title="No flags yet" hint="Walk a station and tap its heads.">
                <MainButton icon="home" label="To the yard" onPress={() => router.back()} />
              </Blank>
            )
          }
        />
      </View>
    </View>
  );
}
