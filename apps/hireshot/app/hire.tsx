import { useState } from 'react';
import { Alert, Pressable, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useTrack } from '@foundry/telemetry';
import { Icon, type IconName } from '@foundry/icons';
import { saySum } from '../src/core/coin.ts';
import {
  clearPictures,
  reopenBack,
  reopenOut,
  stageOf,
  unsettle,
  type Hire,
  type View as HireView,
} from '../src/core/hire.ts';
import { bytesOf, progress, sayProgress } from '../src/core/pairs.ts';
import { sayBytes } from '../src/core/size.ts';
import { sayStamp } from '../src/core/time.ts';
import { sendReport } from '../src/device/papers.ts';
import { LineButton, MainButton } from '../src/pieces/Buttons.tsx';
import { PairFrames, sayPair } from '../src/pieces/Frames.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { GUTTER, useEdges, useNow, useTint } from '../src/pieces/look.ts';
import { NudgeOffer } from '../src/pieces/NudgeOffer.tsx';
import { Column, Foot } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { StateLine } from '../src/pieces/Strip.tsx';
import { forget, work } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

export default function HirePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { hires } = useShelf();
  const hire = hires.find((h) => h.id === id);
  // A hire that was just deleted stays on the page until the page has closed.
  const [begun] = useState(hire);
  const shown = hire ?? begun;
  return shown === undefined ? <Gone /> : <HireBody hire={shown} />;
}

function HireBody({ hire }: { hire: Hire }) {
  const tint = useTint();
  const { width, height } = useWindowDimensions();
  const { sending, send } = useReport(hire);
  const tall = Math.min(((width - GUTTER) / 2) * (4 / 3), height * 0.6);
  return (
    <View style={{ flex: 1, backgroundColor: tint.ground }}>
      <FlashList
        data={[...hire.views]}
        keyExtractor={(view) => view.id}
        ListHeaderComponent={<Head hire={hire} />}
        ListFooterComponent={<More hire={hire} sending={sending} send={send} />}
        renderItem={({ item }) => <PairRow hire={hire} view={item} height={tall} />}
      />
      <Foot>
        <Next hire={hire} sending={sending} send={send} />
      </Foot>
    </View>
  );
}

function useReport(hire: Hire) {
  const track = useTrack();
  const [sending, setSending] = useState(false);
  const send = (): void => {
    if (sending) return;
    setSending(true);
    void sendReport(hire).then((sent) => {
      setSending(false);
      if (sent) track('feature_used', { feature: 'report_shared' });
      else Alert.alert('No report made', 'Free some storage on this phone and try again.');
    });
  };
  return { sending, send };
}

function Fact({ icon, words }: { icon: IconName; words: string }) {
  const tint = useTint();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Icon name={icon} size={18} color={tint.dim} />
      <Say tone="dim" style={{ flex: 1 }}>
        {words}
      </Say>
    </View>
  );
}
function depositFact({ deposit, settled }: Hire): string {
  if (deposit === null) return '';
  if (settled === null) return `Deposit ${saySum(deposit)}`;
  if (settled.kind === 'kept') return `Deposit ${saySum(deposit)}, kept by the firm`;
  return `Deposit ${saySum(deposit)}, ${saySum({ ...deposit, minor: settled.minor })} refunded`;
}
function Head({ hire }: { hire: Hire }) {
  const now = useNow();
  const deposit = depositFact(hire);
  return (
    <View style={{ gap: 20, paddingBottom: 28 }}>
      <Column gap={10}>
        <View style={{ gap: 2 }}>
          <Say kind="title">{hire.thing}</Say>
          <Say tone="dim">{hire.firm}</Say>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2 }}>
          <StateLine hire={hire} now={now} />
          <Say count tone="dim">
            {sayProgress(hire)}
          </Say>
        </View>
        <Fact
          icon="calendar"
          words={`${sayStamp(hire.outAt)}${hire.dueAt === null ? '' : ` to ${sayStamp(hire.dueAt)}`}`}
        />
        {deposit === '' ? null : <Fact icon="money" words={deposit} />}
        {hire.agreement === '' ? null : <Fact icon="number" words={hire.agreement} />}
        {hire.note === '' ? null : <Fact icon="note" words={hire.note} />}
      </Column>
      <NudgeOffer hire={hire} />
    </View>
  );
}

function MarkLine({ icon, word, note }: { icon: IconName; word: string; note: string }) {
  const tint = useTint();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <Icon name={icon} size={18} color={tint.ink} weight="semibold" />
      <Say style={{ flex: 1 }}>
        <Say kind="strong">{word}</Say>
        {note === '' ? '' : `  ${note}`}
      </Say>
    </View>
  );
}
/** One view with both pictures. A touch opens the pair, or the camera while the picture is still to be taken. */
function PairRow({ hire, view, height }: { hire: Hire; view: HireView; height: number }) {
  const edges = useEdges();
  const collecting = stageOf(hire) === 'collecting';
  const open = (): void =>
    collecting
      ? router.push({ pathname: '/walk', params: { id: hire.id, side: 'out', view: view.id } })
      : router.push({ pathname: '/pair', params: { id: hire.id, view: view.id } });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sayPair(view)}
      accessibilityHint={collecting ? 'Opens the camera' : 'Opens both pictures large'}
      onPress={open}
      style={({ pressed }) => ({ gap: 8, paddingBottom: 32, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={edges}>
        <Say kind="name">{view.name}</Say>
      </View>
      <PairFrames view={view} height={height} />
      {view.damage === null && view.changed === null ? null : (
        <View style={{ ...edges, gap: 4 }}>
          {view.damage === null ? null : (
            <MarkLine icon="warning" word="Damaged before" note={view.damage} />
          )}
          {view.changed === null ? null : (
            <MarkLine icon="swap" word="Changed" note={view.changed} />
          )}
        </View>
      )}
    </Pressable>
  );
}

type Reporting = { hire: Hire; sending: boolean; send: () => void };
function Next({ hire, sending, send }: Reporting) {
  const walk = (side: 'out' | 'back') => (): void =>
    router.push({ pathname: '/walk', params: { id: hire.id, side } });
  switch (stageOf(hire)) {
    case 'collecting':
      return <MainButton label="Take pictures" icon="camera" onPress={walk('out')} />;
    case 'away': {
      const { matched, skipped } = progress(hire);
      const begun = matched + skipped > 0;
      return (
        <MainButton
          label={begun ? 'Continue return' : 'Start return'}
          icon="inbound"
          onPress={walk('back')}
        />
      );
    }
    case 'deposit':
      return (
        <MainButton
          label="Settle deposit"
          icon="money"
          onPress={() => router.push({ pathname: '/settle', params: { id: hire.id } })}
        />
      );
    case 'closed':
      return <ReportButton sending={sending} send={send} main />;
  }
}
function ReportButton({
  sending,
  send,
  main = false,
}: Omit<Reporting, 'hire'> & { main?: boolean }) {
  const Shape = main ? MainButton : LineButton;
  return (
    <Shape
      label={sending ? 'Making report' : 'Share report'}
      icon="share"
      spoken="Share a PDF with all pictures of this hire"
      busy={sending}
      onPress={send}
    />
  );
}

function confirm(
  title: string,
  message: string,
  action: string,
  onYes: () => void,
  hard = true,
): void {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: hard ? 'destructive' : 'default', onPress: onYes },
  ]);
}
function More({ hire, sending, send }: Reporting) {
  const stage = stageOf(hire);
  const size = bytesOf(hire);
  const begun = hire.views.some((v) => v.back !== null || v.skip !== null);
  const again =
    stage === 'away' && !begun
      ? {
          words: 'the walk-round',
          step: reopenOut,
          note: 'You can change the walk-round again. The report will say what was changed, and when.',
        }
      : hire.settled !== null && hire.clearedAt === null
        ? { words: 'the deposit', step: unsettle, note: 'The deposit will be open again.' }
        : hire.backAt !== null && hire.clearedAt === null
          ? {
              words: 'the return',
              step: reopenBack,
              note: 'You can change the return again. The report will say that it was reopened.',
            }
          : null;
  const remove = (): void =>
    confirm(
      'Delete this hire?',
      `${hire.thing}, its pictures and notes will be gone from this phone. This cannot be undone.`,
      'Delete',
      () => {
        if (forget(hire.id)) router.dismissTo('/');
      },
    );
  const clear = (): void =>
    confirm(
      'Clear the pictures?',
      `This frees ${sayBytes(size)}. Times, readings and notes stay; the pictures cannot be brought back. Share the report first if you may need it.`,
      'Clear',
      () => work(hire.id, (h) => clearPictures(h, Date.now())),
    );
  return (
    <Column gap={2}>
      {stage === 'closed' ? null : <ReportButton sending={sending} send={send} />}
      <LineButton
        label="Edit details"
        icon="edit"
        onPress={() => router.push({ pathname: '/edit', params: { id: hire.id } })}
      />
      {again === null ? null : (
        <LineButton
          label="Reopen"
          icon="undo"
          spoken={`Reopen ${again.words}`}
          onPress={() =>
            confirm('Reopen?', again.note, 'Reopen', () => work(hire.id, again.step), false)
          }
        />
      )}
      {stage === 'closed' && size > 0 ? (
        <LineButton label="Clear pictures" icon="photo" onPress={clear} />
      ) : null}
      <LineButton label="Delete hire" icon="delete" tone="alert" onPress={remove} />
      <Say kind="small" tone="dim" style={{ paddingTop: 8, paddingBottom: 24 }}>
        {hire.clearedAt !== null
          ? `Pictures cleared ${sayStamp(hire.clearedAt)}`
          : `Pictures take ${sayBytes(size)} on this phone`}
      </Say>
    </Column>
  );
}
