import { useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { runChecks } from '../src/domain/checks.ts';
import { moveItem, moveTo } from '../src/domain/programme.ts';
import { isRunning } from '../src/domain/run.ts';
import { buildTimeline } from '../src/domain/timeline.ts';
import { isAct, type House, type Recital } from '../src/domain/types.ts';
import { changeItems, clearRun, undoItems } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { DO, PROGRAMME } from '../src/strings.ts';
import { ask } from '../src/ui/ask.ts';
import { CueButton, IconButton, PlainButton } from '../src/ui/controls.tsx';
import { Empty } from '../src/ui/Empty.tsx';
import { go } from '../src/ui/go.ts';
import { useH24, useInk, useSides, useTight } from '../src/ui/look.ts';
import { Foot } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Checks } from '../src/views/Checks.tsx';
import { ClockTimeline, type TimelineHandle } from '../src/views/ClockTimeline.tsx';
import { Gone } from '../src/views/Gone.tsx';
import { NudgeAsk } from '../src/views/NudgeAsk.tsx';
import { Verdict } from '../src/views/Verdict.tsx';

export default function ProgrammePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { recitals, house, past } = useStore();
  const recital = recitals.find((r) => r.id === id);
  if (!recital) return <Gone />;
  return (
    <Programme recital={recital} house={house} canUndo={(past[recital.id] ?? []).length > 0} />
  );
}

function Programme({
  recital,
  house,
  canUndo,
}: {
  recital: Recital;
  house: House;
  canUndo: boolean;
}) {
  const ink = useInk();
  const sides = useSides();
  const h24 = useH24();
  const tight = useTight();
  const { memory } = useStore();
  const { id, items, run } = recital;
  const locked = run !== null;
  const [hover, setHover] = useState<{ from: number; to: number } | null>(null);
  const [litId, setLitId] = useState<string | null>(null);
  const line = useRef<TimelineHandle>(null);

  const timeline = useMemo(() => buildTimeline(items, house), [items, house]);
  // While an act is held, the end time is that of the order it would make.
  const ahead = useMemo(
    () => (hover ? buildTimeline(moveTo(items, hover.from, hover.to), house) : timeline),
    [hover, items, house, timeline],
  );
  const checks = useMemo(() => runChecks(recital, house), [recital, house]);
  const timed = items.filter((i) => isAct(i) && i.seconds !== null).length;
  const mayAsk = !recital.sample && timed >= 3 && memory.answer === null;

  const jump = (itemId: string): void => {
    setLitId(itemId);
    line.current?.jump(itemId);
  };
  const openItem = useCallback(
    (itemId: string): void => {
      const item = items.find((i) => i.id === itemId);
      if (!item || locked) return;
      go({
        pathname: isAct(item) ? '/act' : '/break',
        params: { recitalId: id, id: itemId },
      });
    },
    [items, locked, id],
  );
  const move = useCallback(
    (itemId: string, by: 1 | -1): void => {
      changeItems(id, (now) => moveItem(now, itemId, by));
    },
    [id],
  );
  const drop = useCallback(
    (from: number, to: number): boolean => {
      // Together with the new order, or the end time would count the move twice for a moment.
      setHover(null);
      return changeItems(id, (now) => moveTo(now, from, to));
    },
    [id],
  );
  const open = (pathname: '/suggest' | '/papers' | '/run' | '/report'): void =>
    go({ pathname, params: { id } });
  const add = (pathname: '/act' | '/break'): void => go({ pathname, params: { recitalId: id } });
  const clear = (): void =>
    ask(PROGRAMME.clearTitle, PROGRAMME.clearBody, DO.clearRun, () => clearRun(id));

  // Inside the scrolling page the sides are there already.
  const edge = tight ? null : sides;
  const head = (
    <>
      <View style={[edge, { paddingTop: 4, paddingBottom: 8 }]}>
        <Verdict recital={recital} timeline={ahead} />
      </View>
      {locked ? (
        <View style={[edge, { gap: 8, paddingBottom: 8, alignItems: 'flex-start' }]}>
          <Say as="small" shade="pencil">
            {isRunning(recital) ? PROGRAMME.lockedNow : PROGRAMME.locked}
          </Say>
          {isRunning(recital) ? null : (
            <PlainButton label={DO.clearRun} icon="delete" shade="late" onPress={clear} />
          )}
        </View>
      ) : (
        <View style={{ paddingBottom: 6 }}>
          <Checks checks={checks} inset={!tight} onJump={jump} />
        </View>
      )}
    </>
  );
  const tools = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {locked ? null : (
        <View style={{ flexGrow: 1 }}>
          <PlainButton label={DO.suggest} icon="sort" onPress={() => open('/suggest')} />
        </View>
      )}
      <View style={{ flexGrow: 1 }}>
        <PlainButton label={DO.papers} icon="print" onPress={() => open('/papers')} />
      </View>
      {locked ? null : (
        <View style={{ flexGrow: 1 }}>
          <PlainButton label={DO.run} icon="play" onPress={() => open('/run')} />
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: ink.page }}>
      <Stack.Screen
        options={{
          title: recital.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              {canUndo && !locked ? (
                <IconButton label={PROGRAMME.undo} icon="undo" onPress={() => undoItems(id)} />
              ) : null}
              <IconButton
                label={PROGRAMME.edit}
                icon="edit"
                onPress={() => go({ pathname: '/recital', params: { id } })}
              />
            </View>
          ),
        }}
      />
      {items.length === 0 ? (
        <View style={[sides, { flex: 1 }]}>
          <Empty icon="music" title={PROGRAMME.emptyTitle} body={PROGRAMME.emptyBody} />
        </View>
      ) : (
        <>
          {tight ? null : head}
          <ClockTimeline
            ref={line}
            timeline={timeline}
            house={house}
            start={recital.start}
            h24={h24}
            checks={checks}
            litId={litId}
            locked={locked}
            onOpen={openItem}
            onMove={move}
            onHover={setHover}
            onDrop={drop}
            head={tight ? head : null}
            foot={
              <View style={{ gap: 14, paddingTop: 18 }}>
                {tight ? tools : null}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {locked ? null : (
                    <PlainButton
                      label={DO.addBreak}
                      icon="refreshments"
                      onPress={() => add('/break')}
                    />
                  )}
                  <PlainButton label={PROGRAMME.stage} icon="swap" onPress={() => go('/stage')} />
                </View>
                {mayAsk ? <NudgeAsk /> : null}
              </View>
            }
          />
        </>
      )}
      <Foot>
        {locked ? (
          <CueButton
            label={isRunning(recital) ? DO.run : DO.openReport}
            icon={isRunning(recital) ? 'play' : 'chart'}
            onPress={() => open(isRunning(recital) ? '/run' : '/report')}
          />
        ) : (
          <CueButton label={DO.addAct} icon="add" onPress={() => add('/act')} />
        )}
        {items.length === 0 || tight ? null : tools}
      </Foot>
    </View>
  );
}
