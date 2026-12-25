import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { useReviewAtRest } from '@foundry/review-request';
import { freshId } from '../src/ids.ts';
import { now, useKept } from '../src/keep/store.ts';
import { change, tickHand } from '../src/phone/act.ts';
import { review } from '../src/phone/review.ts';
import { Keypad, type Key } from '../src/ui/Keypad.tsx';
import { DIGITS, EDGE, FINGER, ON_WELL, useLook, useStill, WELL } from '../src/ui/look.ts';
import { IconButton, MainButton, SideButton } from '../src/ui/press.tsx';
import { Blank, Sheet } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { usePins } from '../src/ui/usePins.ts';
import { useToday } from '../src/ui/useToday.ts';
import { YardPicture } from '../src/ui/YardPicture.tsx';
import { addStation, moveFlag, nextNumber } from '../src/yard/change.ts';
import { many } from '../src/yard/say.ts';
import type { Spot } from '../src/yard/spot.ts';
import type { View as YardView } from '../src/yard/types.ts';

/** First start: no picture yet. */
function FirstView() {
  return (
    <Sheet>
      <View style={{ height: 40 }} />
      <Blank
        icon="flag"
        title="Start with a picture"
        hint="Stand where you see most of the lawn. The flags go on that picture."
      >
        <MainButton icon="camera" label="Add view" onPress={() => router.push('/view')} />
        <SideButton
          icon="restore"
          label="Restore backup"
          onPress={() => router.push('/settings')}
        />
      </Blank>
    </Sheet>
  );
}

/** Names of the views along the top of the picture. */
function Views({
  views,
  shown,
  onShow,
}: {
  views: readonly YardView[];
  shown: string;
  onShow: (id: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      style={{ flex: 1 }}
      contentContainerStyle={{ gap: 4, paddingStart: EDGE - 8 }}
    >
      {views.map((v) => (
        <Pressable
          key={v.id}
          onPress={() => onShow(v.id)}
          onLongPress={() => router.push({ pathname: '/view', params: { id: v.id } })}
          accessibilityRole="tab"
          accessibilityLabel={v.name}
          accessibilityState={{ selected: v.id === shown }}
          accessibilityActions={[{ name: 'longpress', label: 'Edit view' }]}
          onAccessibilityAction={() => router.push({ pathname: '/view', params: { id: v.id } })}
          style={{
            minHeight: FINGER,
            justifyContent: 'center',
            paddingHorizontal: 8,
            borderBottomWidth: 3,
            borderColor: v.id === shown ? ON_WELL : 'transparent',
          }}
        >
          <Type cut="strong" style={{ color: ON_WELL, opacity: v.id === shown ? 1 : 0.75 }}>
            {v.name}
          </Type>
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** The other pages, along the foot of the panel. */
function Tool({
  icon,
  label,
  say = label,
  onPress,
}: {
  icon: IconName;
  label: string;
  say?: string;
  onPress: () => void;
}) {
  const look = useLook();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={say}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: FINGER + 4,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        borderRadius: 12,
        backgroundColor: pressed ? look.line : 'transparent',
      })}
    >
      <Icon name={icon} size={21} color={look.ink} weight="semibold" />
      <Type
        cut="small"
        hue="soft"
        numberOfLines={1}
        maxFontSizeMultiplier={1.5}
        style={{ fontSize: 11, lineHeight: 14 }}
      >
        {label}
      </Type>
    </Pressable>
  );
}

export default function Yard() {
  const look = useLook();
  const still = useStill();
  const today = useToday();
  const { yard } = useKept();
  const asked = useLocalSearchParams<{ view?: string; station?: string; asked?: string }>();
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const wide = width > height && width >= 600;

  const [viewId, setView] = useState<string | null>(null);
  const [station, setStation] = useState<string | null>(null);
  // A nudge, or a page that has just added something, says what to show.
  useEffect(() => {
    if (asked.view === undefined && asked.station === undefined) return;
    if (asked.view !== undefined) setView(asked.view);
    // Whoever asks for a view wants to see everything that stands in it.
    setStation(asked.station ?? null);
    // `asked.asked` differs each time, so the same view can be asked for twice.
  }, [asked.view, asked.station, asked.asked]);

  const view = yard.views.find((v) => v.id === viewId) ?? yard.views[0];
  const chosen = yard.stations.find((s) => s.id === station);
  const { pins, plates } = usePins(yard, view?.id ?? '', chosen?.id ?? null);
  const keys = useMemo<readonly Key[]>(
    () =>
      yard.stations.map((s) => {
        const heads = yard.heads.filter((h) => h.station === s.id);
        const hurt = heads.filter((h) => h.trouble !== null).length;
        return { station: s, heads: heads.length, hurt };
      }),
    [yard],
  );
  useReviewAtRest(review, () => now().state === 'open');

  const touch = useCallback((id: string) => router.push({ pathname: '/flag', params: { id } }), []);
  const shownView = view?.id;
  const moved = useCallback(
    (id: string, to: Spot) => {
      if (shownView !== undefined) change((y) => moveFlag(y, id, { view: shownView, ...to }));
    },
    [shownView],
  );
  if (view === undefined) return <FirstView />;

  const no = nextNumber(yard);
  const addKey = (): void => {
    const id = freshId();
    if (no !== null && change((y) => addStation(y, { id, no, addedOn: today }))) setStation(id);
  };
  const hurt = keys.reduce((n, k) => n + k.hurt, 0) + yard.parts.filter((p) => p.trouble).length;
  const standing = keys.find((k) => k.station.id === chosen?.id);
  const summary =
    standing === undefined
      ? [
          many(yard.heads.length, 'flag'),
          hurt > 0 ? many(hurt, 'open problem') : 'no open problems',
        ]
      : [
          many(standing.heads, 'flag'),
          standing.station.walkedOn === null ? 'never walked' : standing.station.waters,
        ];

  const tools = (
    <View style={{ flexDirection: 'row', paddingHorizontal: EDGE - 10 }}>
      <Tool
        icon="box"
        label="Part"
        say="Add a buried part"
        onPress={() => router.push({ pathname: '/part', params: { view: view.id } })}
      />
      <Tool icon="document" label="Chart" say="Door chart" onPress={() => router.push('/chart')} />
      <Tool icon="wrench" label="Log" say="Repairs" onPress={() => router.push('/log')} />
      <Tool icon="checklist" label="Season" onPress={() => router.push('/season')} />
      <Tool icon="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
  const panel = (
    <View
      style={{
        width: wide ? Math.min(380, width * 0.42) : undefined,
        backgroundColor: look.panel,
        borderTopStartRadius: 18,
        borderTopEndRadius: wide ? 0 : 18,
        paddingTop: wide ? inset.top + 10 : 10,
        paddingBottom: Math.max(8, inset.bottom),
        paddingEnd: wide ? inset.right : 0,
        gap: 8,
        justifyContent: wide ? 'space-between' : undefined,
      }}
    >
      <Keypad
        keys={keys}
        pressed={chosen?.id ?? null}
        onPress={(id) => setStation(id === chosen?.id ? null : id)}
        onAdd={no === null ? undefined : addKey}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          // As high as the main button, so that the picture keeps its place when a key is pressed.
          minHeight: 56,
          gap: 12,
          paddingHorizontal: EDGE,
        }}
      >
        <Pressable
          disabled={chosen === undefined}
          onPress={() => chosen && router.push({ pathname: '/station', params: { id: chosen.id } })}
          accessibilityRole={chosen === undefined ? 'text' : 'button'}
          accessibilityHint={chosen === undefined ? undefined : 'Opens the station'}
          style={{
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: 150,
            minHeight: FINGER,
            justifyContent: 'center',
          }}
        >
          <Type cut="name" numberOfLines={2} style={{ fontFamily: DIGITS }}>
            {chosen === undefined
              ? yard.stations.length === 0
                ? 'No stations yet'
                : 'Whole yard'
              : chosen.name || `Station ${chosen.no}`}
          </Type>
          <Type cut="small" hue="soft" numberOfLines={2}>
            {summary.filter((w) => w !== '').join(', ')}
          </Type>
        </Pressable>
        {yard.stations.length === 0 ? (
          <MainButton icon="add" label="Add station 1" onPress={addKey} />
        ) : null}
        {chosen === undefined ? null : (
          <MainButton
            icon="walk"
            label={`Walk ${chosen.no}`}
            say={`Walk station ${chosen.no}`}
            onPress={() => {
              tickHand();
              router.push({ pathname: '/walk', params: { station: chosen.id, view: view.id } });
            }}
          />
        )}
      </View>
      {tools}
    </View>
  );
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: WELL }}>
      <View style={{ flex: 1 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingTop: inset.top,
            paddingStart: wide ? inset.left : 0,
          }}
        >
          <IconButton
            onPicture
            icon="list"
            label="Roll call: all flags as a list"
            onPress={() => router.push('/roll')}
          />
          <Views views={yard.views} shown={view.id} onShow={setView} />
          <IconButton
            onPicture
            icon="edit"
            label={`Edit ${view.name}`}
            onPress={() => router.push({ pathname: '/view', params: { id: view.id } })}
          />
          <IconButton onPicture icon="add" label="Add view" onPress={() => router.push('/view')} />
        </View>
        <YardPicture
          key={view.id}
          picture={view.picture}
          pins={pins}
          plates={plates}
          still={still}
          onLawn={() => setStation(null)}
          onTouch={touch}
          onMoved={moved}
          onLifted={tickHand}
        />
      </View>
      {panel}
    </View>
  );
}
