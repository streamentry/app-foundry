import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useTrack } from '@foundry/telemetry';
import { clock, length } from '../src/domain/clock.ts';
import { minuteOf } from '../src/domain/days.ts';
import * as run from '../src/domain/run.ts';
import { isAct, type House, type Item, type Recital } from '../src/domain/types.ts';
import { NEED_NAMES, itemName, listNames, pieceLine, setupName } from '../src/domain/words.ts';
import { canUndoTap, clearRun, tapRun, type RunTap } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { DO, PROGRAMME, RUN, driftWords } from '../src/strings.ts';
import { ask, useOnceAtATime } from '../src/ui/ask.ts';
import { CueButton, Flag, IconButton, PlainButton } from '../src/ui/controls.tsx';
import { Empty } from '../src/ui/Empty.tsx';
import { useH24, useInk, useNow, useSides, useTight } from '../src/ui/look.ts';
import { BREAK_ICON } from '../src/ui/marks.ts';
import { Foot, Page } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { TimeRow } from '../src/ui/TimeRow.tsx';
import { Gone } from '../src/views/Gone.tsx';

export default function RunPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { recitals, house } = useStore();
  const recital = recitals.find((r) => r.id === id);
  if (!recital) return <Gone />;
  if (recital.items.length === 0)
    return (
      <Page>
        <Empty icon="music" title={PROGRAMME.emptyTitle} body={PROGRAMME.emptyBody} />
      </Page>
    );
  return <Desk recital={recital} house={house} />;
}

/** Now, next, in the wings, and one button. Everything else on this page is reading. */
function Desk({ recital, house }: { recital: Recital; house: House }) {
  useKeepAwake();
  const ink = useInk();
  const sides = useSides();
  const h24 = useH24();
  const track = useTrack();
  const alone = useOnceAtATime();
  const tight = useTight();
  const now = useNow(1000);
  const l = run.live(recital, house, now);
  const items = useMemo(() => new Map(recital.items.map((i) => [i.id, i])), [recital.items]);
  const at = (ms: number): string => clock(minuteOf(new Date(ms)), h24);
  const { phase } = l;
  const done = phase === 'done';
  const early = done && !run.toTheEnd(recital);
  // An end is told late, a call early: the same way round as on the programme.
  const end = `${done ? 'Ended' : 'Ends'} ${at(l.end + 59_999)}`;
  const on = l.nowId === null ? undefined : items.get(l.nowId);
  const next = l.nextId === null ? undefined : items.get(l.nextId);
  const tap = (what: RunTap): void =>
    alone(() => {
      if (tapRun(recital.id, what) && what === 'finish' && l.calls.length === 0)
        track('feature_used', { feature: 'run_finished' });
    });
  const callOf = (id: string): string => at(l.calls.find((c) => c.itemId === id)?.at ?? now);
  const late = l.drift >= 30;

  const tools =
    phase === 'done' ? null : (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <PlainButton
          label={DO.later}
          icon="moveDown"
          off={l.calls.length < 2}
          onPress={() => tap('later')}
        />
        <PlainButton
          label={DO.skip}
          icon="skip"
          off={phase === 'playing' || !next}
          onPress={() => tap('skip')}
        />
        {recital.run ? (
          <PlainButton
            label={DO.endRun}
            icon="stop"
            shade="late"
            onPress={() => ask(RUN.endTitle, RUN.endBody, DO.endRun, () => tap('close'))}
          />
        ) : null}
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: ink.page }}>
      <Stack.Screen
        options={{
          title: recital.name,
          headerRight: () =>
            canUndoTap(recital.id) ? (
              <IconButton label={RUN.undo} icon="undo" onPress={() => tap('undo')} />
            ) : null,
        }}
      />
      <ScrollView contentContainerStyle={[sides, { paddingTop: 8, paddingBottom: 24, gap: 20 }]}>
        <View
          accessible
          accessibilityLabel={early ? end : `${driftWords(l.drift)}. ${end}`}
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: 16,
            rowGap: 2,
            alignItems: 'center',
          }}
        >
          {early ? null : (
            <Flag
              icon={late ? 'overdue' : 'done'}
              shade={late ? 'late' : 'cue'}
              words={driftWords(l.drift)}
            />
          )}
          <Say as="figure">{end}</Say>
        </View>
        <Hint recital={recital} now={now} onClose={() => tap('close')} />

        {phase === 'done' ? (
          <View style={{ gap: 14 }}>
            <Say as="title" accessibilityRole="header">
              {early ? RUN.closed : RUN.doneTitle}
            </Say>
            <View style={{ alignItems: 'flex-start' }}>
              <PlainButton
                label={DO.clearRun}
                icon="delete"
                shade="late"
                onPress={() =>
                  ask(PROGRAMME.clearTitle, PROGRAMME.clearBody, DO.clearRun, () =>
                    clearRun(recital.id),
                  )
                }
              />
            </View>
          </View>
        ) : (
          <View style={{ gap: 4 }}>
            <Say as="small" shade="pencil">
              {phase === 'playing' ? RUN.now : phase === 'before' ? RUN.ready : RUN.between}
            </Say>
            {on ? (
              <>
                <Who item={on} house={house} big />
                <Say
                  as="runClock"
                  shade={l.left < 0 ? 'late' : 'ink'}
                  style={{ writingDirection: 'ltr' }}
                >
                  {length(Math.abs(l.left))}
                </Say>
                <Say as="small" shade={l.left < 0 ? 'late' : 'pencil'}>
                  {l.left < 0 ? RUN.over : RUN.left}
                </Say>
              </>
            ) : null}
          </View>
        )}

        {next ? (
          <Zone title={`${RUN.next} · ${callOf(next.id)}`}>
            <Who item={next} house={house} big={!on} />
          </Zone>
        ) : null}
        {phase === 'done' ? null : (
          <Zone title={RUN.wings}>
            {l.wings.length === 0 ? (
              <Say shade="pencil">{next && isAct(next) ? RUN.lastNext : RUN.nobody}</Say>
            ) : null}
            {l.wings.map((id) => {
              const item = items.get(id);
              return item ? (
                <TimeRow key={id} time={callOf(id)} shade="wait">
                  <Say as="key">{itemName(item)}</Say>
                </TimeRow>
              ) : null;
            })}
          </Zone>
        )}
        <Rest
          calls={l.calls.slice(1).filter((c) => !l.wings.includes(c.itemId))}
          items={items}
          at={at}
        />
        {tight ? tools : null}
      </ScrollView>
      <Foot>
        {phase === 'done' ? (
          <CueButton
            tall={!tight}
            label={DO.openReport}
            icon="chart"
            onPress={() => router.replace({ pathname: '/report', params: { id: recital.id } })}
          />
        ) : phase === 'playing' && on ? (
          <CueButton
            tall={!tight}
            label={DO.finish}
            icon="check"
            spoken={`${DO.finish}: ${itemName(on)}`}
            onPress={() => tap('finish')}
          />
        ) : next ? (
          <CueButton
            tall={!tight}
            label={DO.start}
            icon="play"
            spoken={`${DO.start}: ${itemName(next)}`}
            onPress={() => tap('start')}
          />
        ) : null}
        {tight ? null : tools}
      </Foot>
    </View>
  );
}

/** What is unusual about this run, if anything is. */
function Hint({ recital, now, onClose }: { recital: Recital; now: number; onClose: () => void }) {
  if (run.isStale(recital, now))
    return (
      <View style={{ gap: 8, alignItems: 'flex-start' }}>
        <Say as="head">{RUN.staleTitle}</Say>
        <Say>{RUN.staleBody}</Say>
        <PlainButton label={DO.endRun} icon="stop" shade="late" onPress={onClose} />
      </View>
    );
  if (recital.run?.rehearsal) return <Flag icon="info" shade="pencil" words={RUN.rehearsal} />;
  if (!recital.run && run.offHours(recital, now))
    return <Flag icon="info" shade="pencil" words={RUN.rehearsalAhead} />;
  return null;
}

function Zone({ title, children }: { title: string; children: React.ReactNode }) {
  const ink = useInk();
  return (
    <View style={{ gap: 6, paddingTop: 14, borderTopWidth: 1, borderColor: ink.line }}>
      <Say as="small" shade="pencil" accessibilityRole="header">
        {title}
      </Say>
      {children}
    </View>
  );
}

/** Who, what, and what has to stand on stage for it. */
function Who({ item, house, big }: { item: Item; house: House; big: boolean }) {
  if (!isAct(item)) return <Flag icon={BREAK_ICON[item.kind]} shade="ink" words={itemName(item)} />;
  const music = pieceLine(item.piece, item.composer);
  const bring = [setupName(house, item.setupId), ...item.needs.map((n) => NEED_NAMES[n])].join(
    ', ',
  );
  return (
    <View style={{ gap: 2 }}>
      <Say as={big ? 'title' : 'head'}>{itemName(item)}</Say>
      {music ? <Say as="piece">{music}</Say> : null}
      {item.accompanist ? (
        <Say as="small" shade="pencil">{`with ${listNames([item.accompanist])}`}</Say>
      ) : null}
      <Flag icon="music" shade="pencil" words={bring} />
    </View>
  );
}

function Rest({
  calls,
  items,
  at,
}: {
  calls: readonly run.Call[];
  items: ReadonlyMap<string, Item>;
  at: (ms: number) => string;
}) {
  if (calls.length === 0) return null;
  return (
    <Zone title={RUN.rest}>
      {calls.map((c) => {
        const item = items.get(c.itemId);
        return item ? (
          <TimeRow key={c.itemId} time={at(c.at)}>
            <Say>{itemName(item)}</Say>
          </TimeRow>
        ) : null;
      })}
    </Zone>
  );
}
