import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { LIMITS } from '../src/core/check.ts';
import type { Ruler } from '../src/core/grain.ts';
import { copies, PARTS, type Job, type Part, type Piece } from '../src/core/job.ts';
import { editJob, newId } from '../src/shop/acts.ts';
import { now } from '../src/shop/store.ts';
import { ask, useUnsaved } from '../src/ui/ask.ts';
import { ChalkMark } from '../src/ui/ChalkMark.tsx';
import {
  ChalkButton,
  Choices,
  IconButton,
  Steps,
  SwitchLine,
  TapeButton,
  WordField,
} from '../src/ui/Controls.tsx';
import { useColors } from '../src/ui/looks.ts';
import { Print, Reading } from '../src/ui/Print.tsx';
import { Block, Notice, Sheet } from '../src/ui/Sheet.tsx';
import { LengthLine, TapePad } from '../src/ui/TapePad.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { withJob } from '../src/ui/withJob.tsx';
import { ASK, DO, PART, PIECE } from '../src/words.ts';

type Side = 'w' | 'l';
const blank = (part: Part): Piece => ({
  id: newId(),
  name: '',
  part,
  w: 0,
  l: 0,
  qty: 1,
  centre: false,
  match: false,
  mayTurn: false,
  typical: false,
});

function PieceEditor({ job }: { job: Job }) {
  const { piece: wanted } = useLocalSearchParams<{ piece?: string }>();
  const old = job.pieces.find((p) => p.id === wanted);
  const track = useTrack();
  const colors = useColors();
  const [start, setStart] = useState<Piece>(() => old ?? blank('seat'));
  const [piece, setPiece] = useState(start);
  const [side, setSide] = useState<Side>('w');
  const release = useUnsaved(piece !== start);
  const set = (patch: Partial<Piece>): void => setPiece({ ...piece, ...patch });

  // The worksheet as it is now: "Save, next" has added pieces since this page opened.
  const others = now()
    .jobs.find((j) => j.id === job.id)
    ?.pieces.filter((p) => p.id !== piece.id);
  const taken = others ? copies({ ...job, pieces: others }) : 0;
  const left = LIMITS.copies - taken - piece.qty;
  const tooBig = piece.w > LIMITS.side || piece.l > LIMITS.side;
  const ready = piece.w > 0 && piece.l > 0 && !tooBig && left >= 0;
  const { fabric, ruler } = job;
  const patterned = fabric.repeatV + fabric.repeatH > 0;
  const turnable = fabric.mayRailroad && !fabric.oneWay;

  const once = useOnce();
  const save = (then: 'back' | 'next'): void => once(() => store(then) && then === 'back');
  /** True when the piece is on the worksheet. */
  const store = (then: 'back' | 'next'): boolean => {
    const pieces = now().jobs.find((j) => j.id === job.id)?.pieces;
    if (!ready || !pieces) return false;
    // Without a name it goes by the part it covers.
    const done = { ...piece, name: piece.name.trim() || PART[piece.part] };
    const known = pieces.some((p) => p.id === done.id);
    const list = known ? pieces.map((p) => (p.id === done.id ? done : p)) : [...pieces, done];
    if (!editJob(job.id, { pieces: list })) return false;
    track('feature_used', { feature: 'piece_saved' });
    if (then === 'back') {
      release();
      router.back();
      return true;
    }
    const following = blank(piece.part);
    setStart(following);
    setPiece(following);
    setSide('w');
    return true;
  };
  const remove = (): void =>
    ask(ASK.deletePiece(piece.name), DO.delete, () => {
      if (!editJob(job.id, { pieces: (others ?? []).slice() })) return;
      release();
      router.back();
    });

  return (
    <Sheet
      foot={
        <>
          {old || (others?.length ?? 0) >= LIMITS.pieces - 1 ? null : (
            <ChalkButton label={DO.saveNext} icon="add" off={!ready} onPress={() => save('next')} />
          )}
          <TapeButton label={DO.save} icon="save" off={!ready} onPress={() => save('back')} />
        </>
      }
    >
      <Stack.Screen
        options={{
          title: old ? PIECE.edit : PIECE.add,
          headerRight: old
            ? () => <IconButton icon="delete" label={DO.delete} tone="stop" onPress={remove} />
            : undefined,
        }}
      />
      <Block>
        <Outline piece={piece} ruler={ruler} />
        <LengthLine
          label={PIECE.width}
          grains={piece.w}
          ruler={ruler}
          open={side === 'w'}
          onOpen={() => setSide('w')}
        />
        <LengthLine
          label={PIECE.height}
          grains={piece.l}
          ruler={ruler}
          open={side === 'l'}
          onOpen={() => setSide('l')}
        />
        <TapePad
          key={`${piece.id} ${side}`}
          grains={piece[side]}
          ruler={ruler}
          onChange={(grains) => set({ [side]: grains, typical: false })}
        />
        {tooBig ? (
          <Notice icon="warning" tone="stop">
            {PIECE.tooBig}
          </Notice>
        ) : (
          <Print as="fine" tone="chalk">
            {PIECE.finished}
          </Print>
        )}
      </Block>
      <Block>
        <WordField
          label={PIECE.name}
          icon="tag"
          placeholder={PART[piece.part]}
          value={piece.name}
          onChangeText={(name) => set({ name })}
          maxLength={LIMITS.name}
          returnKeyType="done"
        />
        <Choices
          name={PIECE.part}
          value={piece.part}
          onChange={(part) => set({ part })}
          options={PARTS.map((part) => ({
            value: part,
            label: PART[part],
            mark: <ChalkMark part={part} size={14} color={colors.chalk} />,
          }))}
        />
        <Steps
          name={PIECE.quantity}
          value={String(piece.qty)}
          less={PIECE.fewer}
          more={PIECE.more}
          onLess={piece.qty > 1 ? () => set({ qty: piece.qty - 1 }) : null}
          onMore={piece.qty < 99 && left > 0 ? () => set({ qty: piece.qty + 1 }) : null}
        />
        {left < 10 ? <Notice icon="info">{PIECE.tooMany(Math.max(0, left))}</Notice> : null}
      </Block>
      <Block last>
        <SwitchLine
          words={patterned ? PIECE.centre : [PIECE.centre[0], PIECE.noMotif]}
          icon="target"
          on={piece.centre}
          off={!patterned && !piece.centre}
          onChange={(centre) => set({ centre })}
        />
        <SwitchLine
          words={patterned ? PIECE.match : [PIECE.match[0], PIECE.noMotif]}
          icon="duplicate"
          on={piece.match}
          off={!patterned && !piece.match}
          onChange={(match) => set({ match })}
        />
        <SwitchLine
          words={turnable ? PIECE.turn : [PIECE.turn[0], PIECE.turnNot]}
          icon="turn"
          on={piece.mayTurn}
          off={!turnable && !piece.mayTurn}
          onChange={(mayTurn) => set({ mayTurn })}
        />
        {ready || tooBig ? null : <Notice icon="info">{PIECE.need}</Notice>}
      </Block>
    </Sheet>
  );
}
export default withJob(PieceEditor, false);

/** The piece in its own proportions, with its mark, so that width and height are not mixed up. */
function Outline({ piece, ruler }: { piece: Piece; ruler: Ruler }) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const [w, l] = [piece.w || piece.l || 1, piece.l || piece.w || 1];
  const scale = Math.min(Math.min(220, width * 0.5) / w, 108 / l);
  return (
    <View style={{ height: 150, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            width: Math.max(6, w * scale),
            height: Math.max(6, l * scale),
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1.5,
            borderStyle: piece.w > 0 && piece.l > 0 ? 'solid' : 'dashed',
            borderColor: colors.ink,
            backgroundColor: colors.parts[piece.part],
          }}
        >
          {Math.min(w, l) * scale > 24 ? <ChalkMark part={piece.part} color={colors.ink} /> : null}
        </View>
        <Reading grains={piece.l} ruler={ruler} size={17} tone="chalk" />
      </View>
      <Reading grains={piece.w} ruler={ruler} size={17} tone="chalk" />
    </View>
  );
}
