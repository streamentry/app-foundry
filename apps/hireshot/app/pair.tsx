import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import {
  LENGTHS,
  setChanged,
  stageOf,
  type Hire,
  type Side,
  type View as HireView,
} from '../src/core/hire.ts';
import { sayLate } from '../src/core/report.ts';
import { sayStamp } from '../src/core/time.ts';
import { ChipRow, IconButton, LineButton, MainButton, PickChip } from '../src/pieces/Buttons.tsx';
import { Field } from '../src/pieces/Field.tsx';
import { PairFrames, Picture, SideMark } from '../src/pieces/Frames.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { useUnsaved } from '../src/pieces/leave.ts';
import { GUTTER, useTint } from '../src/pieces/look.ts';
import { Column, Page } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { work } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

export default function PairPage() {
  const params = useLocalSearchParams<{ id: string; view: string }>();
  const hire = useShelf().hires.find((h) => h.id === params.id);
  const view = hire?.views.find((v) => v.id === params.view);
  return hire === undefined || view === undefined ? (
    <Gone />
  ) : (
    <Pair key={view.id} hire={hire} view={view} />
  );
}

function Pair({ hire, view }: { hire: Hire; view: HireView }) {
  const track = useTrack();
  const { width, height } = useWindowDimensions();
  const [mode, setMode] = useState<'both' | 'flip'>('both');
  const [changed, setText] = useState(view.changed);
  const unsaved = changed !== view.changed;
  const release = useUnsaved(unsaved);
  const both = view.out !== null && view.back !== null;
  const at = hire.views.indexOf(view);
  const go = (step: number): void => {
    const next = hire.views[at + step];
    if (next) router.setParams({ view: next.id });
  };
  const save = (): void => {
    if (!work(hire.id, (h) => setChanged(h, view.id, changed))) return;
    if (changed !== null) track('feature_used', { feature: 'change_marked' });
    release();
  };
  const tall = Math.min(((width - GUTTER) / 2) * (4 / 3), height * 0.6);
  return (
    <Page {...(unsaved ? { foot: <MainButton label="Save" icon="save" onPress={save} /> } : {})}>
      <Stack.Screen options={{ title: hire.thing }} />
      <Column>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Say kind="title">{view.name}</Say>
            <Say kind="small" tone="dim" count>{`View ${at + 1} of ${hire.views.length}`}</Say>
          </View>
          {at > 0 && !unsaved ? (
            <IconButton icon="chevronLeft" label="View before" onPress={() => go(-1)} />
          ) : null}
          {at < hire.views.length - 1 && !unsaved ? (
            <IconButton icon="chevronRight" label="Next view" onPress={() => go(1)} />
          ) : null}
        </View>
        {both ? (
          <ChipRow>
            <PickChip
              label="Side by side"
              picked={mode === 'both'}
              onPress={() => setMode('both')}
            />
            <PickChip label="Flip" picked={mode === 'flip'} onPress={() => setMode('flip')} />
          </ChipRow>
        ) : null}
      </Column>
      {both && mode === 'flip' ? <Flip view={view} /> : <PairFrames view={view} height={tall} />}
      <Column>
        {view.damage === null ? null : (
          <Say>
            <Say kind="strong">Damaged before</Say>
            {view.damage === '' ? '' : `  ${view.damage}`}
          </Say>
        )}
        {view.lateAt === null ? null : (
          <Say kind="small" tone="dim">
            {sayLate(view.lateAt)}
          </Say>
        )}
        {both ? (
          <>
            <ChipRow>
              <PickChip
                label="Changed"
                icon="swap"
                role="checkbox"
                picked={changed !== null}
                onPress={() => setText(changed === null ? '' : null)}
              />
            </ChipRow>
            {changed === null ? null : (
              <Field
                label="What changed"
                icon="note"
                multiline
                value={changed}
                maxLength={LENGTHS.mark}
                onChange={setText}
              />
            )}
          </>
        ) : null}
        {stageOf(hire) === 'away' && !unsaved ? (
          <LineButton
            label={view.back === null ? 'Take picture' : 'Retake'}
            icon="camera"
            spoken={`${view.back === null ? 'Take' : 'Look at or retake'} the return picture of ${view.name}`}
            onPress={() =>
              router.push({
                pathname: '/walk',
                params: { id: hire.id, side: 'back', view: view.id },
              })
            }
          />
        ) : null}
      </Column>
    </Page>
  );
}

/** Both pictures in one place. Held down it shows the return; the button does the same without holding. */
function Flip({ view }: { view: HireView }) {
  const tint = useTint();
  const { width, height } = useWindowDimensions();
  const [turned, setTurned] = useState(false);
  const [held, setHeld] = useState(false);
  const side: Side = turned !== held ? 'back' : 'out';
  const tall = Math.min(width * (4 / 3), height * 0.68);
  const layer = (which: Side) => {
    const shot = view[which];
    return shot === null ? null : (
      <View style={{ position: 'absolute', width: '100%', opacity: side === which ? 1 : 0 }}>
        <Picture shot={shot} height={tall} />
      </View>
    );
  };
  const shot = view[side];
  return (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="image"
        accessibilityLabel={`${view.name}, ${side === 'out' ? 'going out' : 'coming back'}`}
        onPressIn={() => setHeld(true)}
        onPressOut={() => setHeld(false)}
        style={{ height: tall, backgroundColor: tint.sheet }}
      >
        {layer('out')}
        {layer('back')}
      </Pressable>
      <View style={{ height: 4, backgroundColor: tint[side] }} />
      <Column gap={2}>
        <SideMark side={side} {...(shot === null ? {} : { words: sayStamp(shot.at) })} />
        <Say kind="small" tone="dim">
          Hold the picture to see the other one.
        </Say>
        <LineButton
          label={turned ? 'Show out' : 'Show back'}
          icon="swap"
          spoken={turned ? 'Show the picture going out' : 'Show the picture coming back'}
          onPress={() => setTurned(!turned)}
        />
      </Column>
    </View>
  );
}
