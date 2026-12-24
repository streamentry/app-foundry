import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, BackHandler, ScrollView, useWindowDimensions, View } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { freshId } from '../src/ids.ts';
import { now, useKept } from '../src/keep/store.ts';
import { change, nodHand, tickHand } from '../src/phone/act.ts';
import { review } from '../src/phone/review.ts';
import { Cloth } from '../src/ui/Flag.tsx';
import { EDGE, ON_WELL, useLook, useStill, WELL } from '../src/ui/look.ts';
import { NudgeOffer } from '../src/ui/NudgeOffer.tsx';
import { IconButton, MainButton, PickChip, SideButton } from '../src/ui/press.tsx';
import { Sheet } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { usePins } from '../src/ui/usePins.ts';
import { useOnce } from '../src/ui/useOnce.ts';
import { useToday } from '../src/ui/useToday.ts';
import { YardPicture } from '../src/ui/YardPicture.tsx';
import { addStation, moveFlag, nextNumber } from '../src/yard/change.ts';
import { GRID, type Spot } from '../src/yard/spot.ts';
import { capital, HEAD_WORDS, many, stationTitle, viewName } from '../src/yard/say.ts';
import { HEAD_KINDS } from '../src/yard/types.ts';
import {
  beginWalk,
  finishWalk,
  hollow,
  howToEnd,
  seen,
  setKind,
  showView,
  tap,
  undo,
  type Walk,
} from '../src/yard/walk.ts';

/** The last page of a walk: what was found, and the next station that nobody has walked. */
function Walked({ walk, missed }: { walk: Walk; missed: number }) {
  const { yard } = useKept();
  const today = useToday();
  const heads = yard.heads.filter((h) => h.station === walk.station);
  const own = yard.stations.find((s) => s.id === walk.station);
  const dark = yard.stations.filter((s) => s.walkedOn === null);
  const next = dark.find((s) => s.no > (own?.no ?? 0)) ?? dark[0];
  const free = nextNumber(yard);
  const go = (station: string): void =>
    router.replace({ pathname: '/walk', params: { station, view: walk.view } });
  const addNext = (): void => {
    const id = freshId();
    if (free !== null && change((y) => addStation(y, { id, no: free, addedOn: today }))) go(id);
  };
  const found = [
    missed > 0 ? `${missed} not seen this time` : '',
    ...HEAD_KINDS.map((kind) => {
      const n = heads.filter((h) => h.head === kind).length;
      return n === 0 ? '' : `${n} ${HEAD_WORDS[kind]}`;
    }),
  ].filter((w) => w !== '');
  return (
    <Sheet
      foot={
        next !== undefined ? (
          <MainButton icon="walk" label={`Walk ${next.no}`} onPress={() => go(next.id)} />
        ) : (
          <MainButton icon="done" label="Back to yard" onPress={() => router.back()} />
        )
      }
    >
      <View style={{ alignItems: 'center', gap: 8, paddingTop: 72, paddingBottom: 12 }}>
        <Cloth no={own?.no ?? 0} size={92} />
        <Type cut="digits" accessibilityRole="header">
          {many(heads.length, 'head')}
        </Type>
        <Type hue="soft" style={{ textAlign: 'center' }}>
          {[stationTitle(yard, walk.station), ...found].join(', ')}
        </Type>
      </View>
      <View style={{ alignItems: 'center' }}>
        {next !== undefined ? (
          <SideButton icon="done" label="Back to yard" onPress={() => router.back()} />
        ) : free !== null ? (
          <SideButton icon="add" label={`Add station ${free}`} onPress={addNext} />
        ) : null}
        <SideButton
          icon="edit"
          label="Name station"
          onPress={() => router.replace({ pathname: '/station', params: { id: walk.station } })}
        />
      </View>
      <NudgeOffer />
    </Sheet>
  );
}

export default function WalkTest() {
  const { station = '', view = '' } = useLocalSearchParams<{ station: string; view: string }>();
  const { yard } = useKept();
  const known =
    yard.stations.some((s) => s.id === station) && yard.views.some((v) => v.id === view);
  // Nothing to walk: opened by an old link, or deleted meanwhile.
  return known ? <Walking key={station} station={station} from={view} /> : <Redirect href="/" />;
}

function Walking({ station, from }: { station: string; from: string }) {
  const look = useLook();
  const still = useStill();
  const today = useToday();
  const track = useTrack();
  const inset = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const wide = width > height && width >= 600;
  const { yard } = useKept();
  const [walk, setWalk] = useState<Walk>(() => beginWalk(yard, station, from).walk);
  const [missed, setMissed] = useState<number | null>(null);
  // Taps can come faster than the screen is drawn. The walk is read and written here, and shown from the state.
  const latest = useRef(walk);
  const keep = useCallback((next: Walk): void => {
    latest.current = next;
    setWalk(next);
  }, []);

  const drop = useCallback(
    (spot: Spot, hit: string | null): void => {
      const before = latest.current;
      let after = before;
      const id = freshId();
      const saved = change((y) => {
        const done = tap({ yard: y, walk: before }, spot, hit, id, today);
        after = done.walk;
        return done.yard;
      });
      if (!saved || after === before) return;
      keep(after);
      tickHand();
    },
    [keep, today],
  );
  const lawn = useCallback((spot: Spot) => drop(spot, null), [drop]);
  const touch = useCallback(
    (id: string) => {
      const at = now().yard.heads.find((h) => h.id === id)?.at;
      if (at !== undefined) drop({ u: at.u, v: at.v }, id);
    },
    [drop],
  );
  const moved = useCallback((id: string, to: Spot) => {
    change((y) => moveFlag(y, id, { view: latest.current.view, ...to }));
  }, []);
  const back = (): void => {
    let after = latest.current;
    const saved = change((y) => {
      const done = undo({ yard: y, walk: latest.current });
      after = done.walk;
      return done.yard;
    });
    if (saved) keep(after);
  };

  const tapped = useMemo(
    () => ({
      tapped: new Set(seen(walk)),
      dropped: new Set(walk.steps.filter((s) => s.did === 'drop').map((s) => s.head)),
    }),
    [walk],
  );
  const { pins, plates } = usePins(yard, walk.view, station, tapped);

  const once = useOnce();
  const end = (missing: boolean): void =>
    once(() => {
      const left = hollow({ yard: now().yard, walk: latest.current }).length;
      const saved = change((y) => finishWalk({ yard: y, walk: latest.current }, today, missing));
      if (!saved) return false;
      nodHand();
      // A look at a dead station is no finished task to ask a review for.
      if (latest.current.steps.length > 0) review.completed();
      track('feature_used', { feature: 'walk_done' });
      setMissed(left);
      return true;
    });
  const finish = (): void => {
    const left = hollow({ yard: now().yard, walk: latest.current });
    const how = howToEnd({ yard: now().yard, walk: latest.current });
    if (how === 'nothing') {
      Alert.alert('No flags in this walk', 'Tap the picture where a head comes up.', [
        { text: 'Keep walking', style: 'cancel' },
        { text: 'Leave', onPress: () => router.back() },
      ]);
      return;
    }
    if (how === 'finish') return end(false);
    const where = [...new Set(left.map((h) => viewName(yard, h.at.view)))].join(', ');
    Alert.alert(
      `${many(left.length, 'flag')} not tapped`,
      `${where}. Mark ${left.length === 1 ? 'it' : 'them'} as not popping up?`,
      [
        { text: 'Mark', onPress: () => end(true) },
        { text: 'Leave as is', onPress: () => end(false) },
        { text: 'Keep walking', style: 'cancel' },
      ],
    );
  };
  const leave = useCallback((): void => {
    if (latest.current.steps.length === 0) return router.back();
    Alert.alert('Stop here?', 'The flags stay. The station does not count as walked.', [
      { text: 'Keep walking', style: 'cancel' },
      { text: 'Stop', onPress: () => router.back() },
    ]);
  }, []);
  useFocusEffect(
    useCallback(() => {
      const press = BackHandler.addEventListener('hardwareBackPress', () => {
        if (missed !== null) return false;
        leave();
        return true;
      });
      return () => press.remove();
    }, [leave, missed]),
  );
  if (missed !== null) return <Walked walk={walk} missed={missed} />;

  const shown = yard.views.find((v) => v.id === walk.view) ?? yard.views[0];
  const no = yard.stations.find((s) => s.id === station)?.no ?? 0;
  const count = seen(walk).length;
  const waiting = hollow({ yard, walk }).length;
  // On a low screen both rows become one, so that the picture keeps its room.
  const short = height < 640;
  const viewChips =
    yard.views.length > 1
      ? yard.views.map((v) => (
          <PickChip
            key={v.id}
            label={v.name}
            chosen={v.id === walk.view}
            onPress={() => keep(showView(latest.current, v.id))}
          />
        ))
      : null;
  const kindChips = HEAD_KINDS.map((kind) => (
    <PickChip
      key={kind}
      label={capital(HEAD_WORDS[kind])}
      say={`Next flags: ${HEAD_WORDS[kind]}`}
      many
      chosen={walk.kind === kind}
      onPress={() => keep(setKind(latest.current, walk.kind === kind ? null : kind))}
    />
  ));
  const strip = (chips: ReactNode) => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: EDGE }}
    >
      {chips}
    </ScrollView>
  );
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: WELL }}>
      <View style={{ flex: 1 }}>
        <View
          style={{
            paddingTop: inset.top,
            paddingHorizontal: 8,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <IconButton onPicture icon="close" label="Stop walk" onPress={leave} />
          <Cloth no={no} size={38} />
          <View
            accessible
            accessibilityLiveRegion="polite"
            accessibilityLabel={`Station ${no}: ${count} tapped${waiting > 0 ? `, ${waiting} still to find` : ''}`}
            style={{ flex: 1 }}
          >
            <Type cut="digits" style={{ color: ON_WELL }}>
              {count}
            </Type>
          </View>
          {waiting > 0 ? (
            <Type cut="strong" style={{ color: ON_WELL }} accessibilityElementsHidden>
              {waiting} to find
            </Type>
          ) : null}
          <IconButton
            onPicture
            icon="undo"
            label="Undo last tap"
            off={walk.steps.length === 0}
            onPress={back}
          />
        </View>
        <YardPicture
          key={walk.view}
          picture={shown?.picture ?? null}
          pins={pins}
          plates={plates}
          still={still}
          onLawn={lawn}
          onTouch={touch}
          onMoved={moved}
          onLifted={tickHand}
        />
      </View>
      <View
        style={{
          width: wide ? Math.min(340, width * 0.4) : undefined,
          backgroundColor: look.panel,
          paddingTop: wide ? inset.top + 14 : 12,
          paddingBottom: Math.max(12, inset.bottom),
          paddingEnd: wide ? inset.right : 0,
          gap: 10,
          justifyContent: 'flex-end',
        }}
      >
        {/* Always there and always two lines high: the picture must not move under a tapping finger. */}
        <Type
          cut="small"
          hue="soft"
          numberOfLines={2}
          style={{ paddingHorizontal: EDGE, minHeight: 36 * Math.max(1, fontScale) }}
        >
          {count === 0
            ? waiting === 0
              ? `Turn on station ${no} at the controller. Tap where a head comes up.`
              : `Turn on station ${no}. Tap each hollow flag that comes up, and any new head.`
            : 'Two fingers zoom. Hold a flag to move it.'}
        </Type>
        {short ? (
          strip(
            <>
              {kindChips}
              {viewChips}
            </>,
          )
        ) : (
          <>
            {viewChips === null ? null : strip(viewChips)}
            {strip(kindChips)}
          </>
        )}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: EDGE,
          }}
        >
          <SideButton
            icon="flag"
            label="Add flag"
            say="Add a flag in the middle of the picture"
            hue="ink"
            onPress={() => drop({ u: GRID / 2, v: GRID / 2 }, null)}
          />
          <View style={{ flex: 1 }}>
            <MainButton icon="done" label="Done" say="Finish this station" onPress={finish} />
          </View>
        </View>
      </View>
    </View>
  );
}
