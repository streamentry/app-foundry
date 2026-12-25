import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Stack } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useReviewAtRest } from '@foundry/review-request';
import { Icon } from '@foundry/icons';
import { dayOf, daysBetween } from '../src/domain/days.ts';
import { mayAsk } from '../src/domain/milestone.ts';
import { isRunning, live } from '../src/domain/run.ts';
import { buildTimeline, verdict } from '../src/domain/timeline.ts';
import { isAct, type House, type Recital } from '../src/domain/types.ts';
import { dateText } from '../src/services/files.ts';
import { addSample } from '../src/state/act.ts';
import { review } from '../src/state/review.ts';
import { current, useStore } from '../src/state/store.ts';
import { DO, HOME, actCount, driftWords, untilWords, verdictWords } from '../src/strings.ts';
import { CueButton, Flag, IconButton, PlainButton } from '../src/ui/controls.tsx';
import { Empty } from '../src/ui/Empty.tsx';
import { useH24, useInk, useNow, useSides } from '../src/ui/look.ts';
import { TONE } from '../src/ui/marks.ts';
import { go } from '../src/ui/go.ts';
import { Foot } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Strip } from '../src/ui/Strip.tsx';

const openProgramme = (id: string): void => go({ pathname: '/programme', params: { id } });
const openRecital = (r: Recital): void => {
  if (isRunning(r)) go({ pathname: '/run', params: { id: r.id } });
  else if (r.run && !r.run.rehearsal) go({ pathname: '/report', params: { id: r.id } });
  else openProgramme(r.id);
};

type Entry =
  | { readonly kind: 'bill'; readonly recital: Recital }
  | { readonly kind: 'head'; readonly title: string }
  | { readonly kind: 'line'; readonly recital: Recital };

/** The one that runs or comes next as a playbill, then what follows, then what was. */
function arrange(recitals: readonly Recital[], today: string): readonly Entry[] {
  const byDate = [...recitals].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start,
  );
  const running = byDate.find(isRunning);
  const done = (r: Recital): boolean =>
    r.date < today || (r.run !== null && !r.run.rehearsal && !isRunning(r));
  const ahead = byDate.filter((r) => r !== running && !done(r));
  const past = byDate.filter((r) => r !== running && done(r)).reverse();
  const first = running ?? ahead[0];
  const later = ahead.filter((r) => r !== first);
  const line = (recital: Recital): Entry => ({ kind: 'line', recital });
  return [
    ...(first ? [{ kind: 'bill', recital: first } as const] : []),
    ...(later.length > 0 ? [{ kind: 'head', title: HOME.later } as const, ...later.map(line)] : []),
    ...(past.length > 0 ? [{ kind: 'head', title: HOME.past } as const, ...past.map(line)] : []),
  ];
}

export default function Home() {
  const ink = useInk();
  const sides = useSides();
  const { recitals, house } = useStore();
  const today = dayOf(new Date(useNow(60_000)));
  const entries = useMemo(() => arrange(recitals, today), [recitals, today]);
  useReviewAtRest(review, () => mayAsk(current().recitals, Date.now()));
  return (
    <View style={{ flex: 1, backgroundColor: ink.page }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton label={HOME.settings} icon="settings" onPress={() => go('/settings')} />
          ),
        }}
      />
      <FlashList
        data={entries}
        keyExtractor={(e) => (e.kind === 'head' ? e.title : e.recital.id)}
        getItemType={(e) => e.kind}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item }) => (
          <View style={sides}>
            {item.kind === 'head' ? (
              <Say as="head" accessibilityRole="header" style={{ marginTop: 26, marginBottom: 4 }}>
                {item.title}
              </Say>
            ) : item.kind === 'bill' ? (
              <Bill recital={item.recital} house={house} today={today} />
            ) : (
              <Line recital={item.recital} house={house} />
            )}
          </View>
        )}
        ListEmptyComponent={
          <View style={sides}>
            <Empty icon="music" title={HOME.emptyTitle} body={HOME.emptyBody}>
              <View style={{ alignItems: 'flex-start' }}>
                <PlainButton label={DO.openSample} icon="reveal" onPress={() => addSample()} />
              </View>
            </Empty>
          </View>
        }
      />
      <Foot>
        <CueButton label={DO.addRecital} icon="add" onPress={() => go('/recital')} />
      </Foot>
    </View>
  );
}

/** The next recital, set like a playbill: when, what, how it stands, and the whole of it as one line. */
function Bill({ recital, house, today }: { recital: Recital; house: House; today: string }) {
  const ink = useInk();
  const h24 = useH24();
  const now = useNow(15_000);
  const timeline = useMemo(() => buildTimeline(recital.items, house), [recital.items, house]);
  const running = isRunning(recital);
  const { ends, note, tone } = verdictWords(verdict(recital, timeline), timeline.guesses, h24);
  const when = running ? HOME.running : untilWords(daysBetween(today, recital.date));
  const drift = running ? driftWords(live(recital, house, now).drift) : null;
  const acts = recital.items.filter(isAct).length;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openRecital(recital)}
      style={({ pressed }) => ({
        marginTop: 8,
        padding: 18,
        gap: 10,
        borderStartWidth: 8,
        borderColor: ink.cue,
        borderTopEndRadius: 12,
        borderBottomEndRadius: 12,
        backgroundColor: pressed ? ink.line : ink.sheet,
      })}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, alignItems: 'center' }}>
        <Flag icon={running ? 'play' : 'calendar'} shade="cue" words={when} />
        <Say as="small" shade="pencil">
          {dateText(recital.date)}
        </Say>
      </View>
      <Say as="title">{recital.name}</Say>
      {recital.venue ? <Say shade="pencil">{recital.venue}</Say> : null}
      {acts > 0 ? <Strip timeline={timeline} house={house} height={34} /> : null}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: 14,
          rowGap: 4,
          alignItems: 'center',
        }}
      >
        <Say as="figure">{drift ?? (acts > 0 ? ends : HOME.noActs)}</Say>
        {!running && acts > 0 && note ? (
          <Flag icon={TONE[tone].icon} shade={TONE[tone].shade} words={note} />
        ) : null}
      </View>
      {recital.sample ? <Flag icon="info" shade="pencil" words={HOME.sample} /> : null}
    </Pressable>
  );
}

function Line({ recital, house }: { recital: Recital; house: House }) {
  const ink = useInk();
  const timeline = useMemo(() => buildTimeline(recital.items, house), [recital.items, house]);
  const acts = recital.items.filter(isAct).length;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openRecital(recital)}
      style={({ pressed }) => ({
        minHeight: 68,
        paddingVertical: 10,
        gap: 6,
        borderBottomWidth: 1,
        borderColor: ink.line,
        backgroundColor: pressed ? ink.line : 'transparent',
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name={recital.run ? 'chart' : 'music'} size={22} color={ink.pencil} />
        <View style={{ flex: 1 }}>
          <Say as="people">{recital.name}</Say>
          <Say as="small" shade="pencil">
            {`${dateText(recital.date)} · ${recital.run ? HOME.ran : acts > 0 ? actCount(acts) : HOME.noActs}`}
          </Say>
        </View>
        <Icon name="chevronRight" size={16} color={ink.pencil} />
      </View>
      {acts > 0 ? <Strip timeline={timeline} house={house} height={8} /> : null}
    </Pressable>
  );
}
