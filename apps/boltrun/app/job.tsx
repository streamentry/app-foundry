import { useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { LIMITS } from '../src/core/check.ts';
import { sayOrder, writeLength, writeOrder } from '../src/core/grain.ts';
import {
  compare,
  copies,
  orderedShort,
  STAGES,
  typicalCount,
  type Estimate,
  type Job,
  type Piece,
} from '../src/core/job.ts';
import type { Run } from '../src/core/layout.ts';
import { writeMoney } from '../src/core/money.ts';
import { pieceNames } from '../src/core/sheet.ts';
import { duplicate, editJob, removeJob, setStage } from '../src/shop/acts.ts';
import { agree, refuse } from '../src/shop/nudger.ts';
import { useShop } from '../src/shop/store.ts';
import { ask } from '../src/ui/ask.ts';
import { ChalkMark } from '../src/ui/ChalkMark.tsx';
import { LyingRoll } from '../src/ui/ClothPicture.tsx';
import { ChalkButton, Choices, IconButton, TapeButton } from '../src/ui/Controls.tsx';
import { EmptyRoll } from '../src/ui/EmptyRoll.tsx';
import { useColors } from '../src/ui/looks.ts';
import { Heading, Print, Reading } from '../src/ui/Print.tsx';
import { Block, Notice, Sheet } from '../src/ui/Sheet.tsx';
import { turnTo, useOnce } from '../src/ui/useOnce.ts';
import { STAGE_ICON, writeDay } from '../src/ui/stage.ts';
import { TapeEdge } from '../src/ui/TapeEdge.tsx';
import { ASK, DO, PART, RUN, STAGE, WHY, WORKSHEET } from '../src/words.ts';

export default function Worksheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useShop().jobs.find((j) => j.id === id);
  if (!job)
    return (
      <Sheet>
        <Block last>
          <EmptyRoll icon="empty" words={WORKSHEET.gone} />
        </Block>
      </Sheet>
    );
  return <Open key={job.id} job={job} />;
}

const go = (pathname: string, job: Job, piece?: string): void =>
  turnTo(pathname, piece ? { id: job.id, piece } : { id: job.id });

function Open({ job }: { job: Job }) {
  const { chosen } = compare(job);
  const once = useOnce();
  const empty = job.pieces.length === 0;
  const ready = chosen.ok && chosen.order > 0;
  const full = job.pieces.length >= LIMITS.pieces || copies(job) >= LIMITS.copies;
  return (
    <Sheet
      foot={
        empty ? (
          <TapeButton label={DO.addPiece} icon="add" onPress={() => go('/piece', job)} />
        ) : (
          <TapeButton
            label={DO.cutSheet}
            icon="scissors"
            off={!ready}
            onPress={() => go('/sheet', job)}
          />
        )
      }
    >
      <Stack.Screen
        options={{
          title: job.name,
          headerRight: () => (
            <IconButton icon="edit" label={WORKSHEET.edit} onPress={() => go('/name', job)} />
          ),
        }}
      />
      {empty && !ready ? (
        <Block>
          <EmptyRoll icon="ruler" words={WORKSHEET.nothing} />
        </Block>
      ) : (
        <Answer job={job} />
      )}
      <Pieces job={job} full={full} />
      <Block>
        <Row
          icon="photo"
          title={job.fabric.name.trim() || WORKSHEET.noName}
          label={WORKSHEET.cloth}
          note={clothNote(job)}
          onPress={() => go('/cloth', job)}
        />
        <Row
          icon="plusMinus"
          title={WORKSHEET.extras}
          label={WORKSHEET.extras}
          note={extrasNote(job)}
          onPress={() => go('/extras', job)}
        />
      </Block>
      <StageBlock job={job} ready={ready} />
      <Block last>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
          <ChalkButton
            label={WORKSHEET.duplicate}
            icon="duplicate"
            onPress={() =>
              once(() => {
                const copy = duplicate(job.id);
                if (copy) router.replace({ pathname: '/job', params: { id: copy } });
                return copy !== null;
              })
            }
          />
          <ChalkButton
            label={DO.delete}
            icon="delete"
            tone="stop"
            spoken={`${DO.delete}, ${job.name}`}
            onPress={() =>
              ask(ASK.deleteJob(job.name), DO.delete, () => {
                if (removeJob(job.id)) router.dismissTo('/');
              })
            }
          />
        </View>
      </Block>
    </Sheet>
  );
}

const clothNote = ({ fabric, ruler }: Job): string => {
  const say = (g: number): string => writeLength(g, ruler);
  const repeats = fabric.repeatV + fabric.repeatH > 0;
  return [
    WORKSHEET.wide(say(fabric.width)),
    repeats ? WORKSHEET.repeat(say(fabric.repeatV), say(fabric.repeatH)) : WORKSHEET.noRepeat,
    fabric.oneWay ? WORKSHEET.oneWay : '',
  ]
    .filter(Boolean)
    .join(', ');
};
const extrasNote = ({ welt, seam, waste, spareRepeat, fabric, ruler }: Job): string => {
  const say = (g: number): string => writeLength(g, ruler);
  return [
    welt.length > 0 ? WORKSHEET.welt(say(welt.length), welt.bias) : WORKSHEET.noWelt,
    WORKSHEET.seam(say(seam)),
    WORKSHEET.waste(waste),
    spareRepeat && fabric.repeatV > 0 ? WORKSHEET.spare : '',
  ]
    .filter(Boolean)
    .join(', ');
};

/** The length to order and the roll it comes from, or which piece stands in the way. */
function Answer({ job }: { job: Job }) {
  const { width } = useWindowDimensions();
  const [room, setRoom] = useState(width);
  const { chosen, other, saves } = compare(job);
  const pieces = useMemo(() => pieceNames(job), [job]);
  const short = orderedShort(job);
  const { price } = job.fabric;
  return (
    <>
      <TapeEdge length={chosen.ok ? chosen.order : 0} ruler={job.ruler} />
      <Block>
        {chosen.ok ? (
          <>
            <View accessibilityLiveRegion="polite" style={{ gap: 2 }}>
              <Print as="fine" tone="chalk">
                {WORKSHEET.order}
              </Print>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'flex-end',
                  columnGap: 18,
                }}
              >
                <Reading grains={chosen.order} ruler={job.ruler} of="order" size={52} />
                {price && chosen.cost !== null ? (
                  <View style={{ paddingBottom: 10 }}>
                    <Print as="section">{writeMoney(chosen.cost, price.currency)}</Print>
                  </View>
                ) : null}
              </View>
            </View>
            {short > 0 && job.ordered !== null ? (
              <Notice icon="warning" tone="stop">
                {WORKSHEET.short(writeOrder(job.ordered, job.ruler), writeOrder(short, job.ruler))}
              </Notice>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={WORKSHEET.openRoll}
              onPress={() => go('/roll', job)}
              onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
              style={{ gap: 6, minHeight: 60 }}
            >
              <LyingRoll job={job} estimate={chosen} pieces={pieces} width={room} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 }}>
                <OpenIcon />
                <Print as="press" tone="link">
                  {WORKSHEET.openRoll}
                </Print>
              </View>
            </Pressable>
          </>
        ) : (
          <Stopped job={job} estimate={chosen} />
        )}
        {other ? <Runs job={job} chosen={chosen} other={other} saves={saves} /> : null}
      </Block>
    </>
  );
}
function OpenIcon() {
  return <Icon name="zoomIn" size={18} color={useColors().link} />;
}

function Stopped({ job, estimate }: { job: Job; estimate: Extract<Estimate, { ok: false }> }) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="refuse" size={30} color={colors.stop} />
        <Print as="section" tone="stop" accessibilityRole="header">
          {WORKSHEET.stuck}
        </Print>
      </View>
      {estimate.stuck.map(({ cutId, why }) => {
        const piece = job.pieces.find((p) => p.id === cutId);
        return piece ? <Print key={cutId}>{`${piece.name} ${WHY[why]}.`}</Print> : null;
      })}
      <Print as="fine" tone="chalk">
        {WORKSHEET.stuckHelp}
      </Print>
    </View>
  );
}

function Runs({
  job,
  chosen,
  other,
  saves,
}: {
  readonly job: Job;
  readonly chosen: Estimate;
  readonly other: Estimate;
  readonly saves: number;
}) {
  const track = useTrack();
  const total = (run: Run): string => {
    const e = chosen.run === run ? chosen : other;
    return e.ok ? writeOrder(e.order, job.ruler) : WORKSHEET.noFit;
  };
  const said = (run: Run): string => {
    const e = chosen.run === run ? chosen : other;
    return e.ok ? sayOrder(e.order, job.ruler) : WORKSHEET.noFit;
  };
  return (
    <View style={{ gap: 8 }}>
      <Choices
        name={WORKSHEET.runs}
        value={chosen.run}
        onChange={(run) => {
          if (run !== chosen.run && editJob(job.id, { run }))
            track('feature_used', { feature: 'run_switched' });
        }}
        options={(['up', 'railroad'] as const).map((run) => ({
          value: run,
          label: `${RUN[run]}: ${total(run)}`,
          spoken: `${RUN[run]}, ${said(run)}`,
        }))}
      />
      {saves > 0 ? (
        <Notice icon="hint" tone="good">
          {`${RUN[other.run]}: ${WORKSHEET.saves(writeOrder(saves, job.ruler)).toLowerCase()}`}
        </Notice>
      ) : null}
    </View>
  );
}

function Pieces({ job, full }: { job: Job; full: boolean }) {
  const typical = typicalCount(job);
  if (job.pieces.length === 0) return null;
  return (
    <Block>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Heading>{WORKSHEET.pieces}</Heading>
        </View>
        <IconButton icon="add" label={DO.addPiece} off={full} onPress={() => go('/piece', job)} />
      </View>
      {full ? <Notice icon="info">{WORKSHEET.fullTable}</Notice> : null}
      {typical > 0 ? (
        <View style={{ gap: 2 }}>
          <Notice icon="ruler" tone="ink">
            {WORKSHEET.typical(typical)}
          </Notice>
          <ChalkButton
            label={DO.allMeasured}
            icon="check"
            onPress={() =>
              ask(
                ASK.measured,
                DO.allMeasured,
                () =>
                  void editJob(job.id, {
                    pieces: job.pieces.map((p) => ({ ...p, typical: false })),
                  }),
                false,
              )
            }
          />
        </View>
      ) : null}
      <View>
        {job.pieces.map((piece) => (
          <PieceLine key={piece.id} job={job} piece={piece} />
        ))}
      </View>
    </Block>
  );
}

function PieceLine({ job, piece }: { job: Job; piece: Piece }) {
  const colors = useColors();
  const say = (g: number): string => writeLength(g, job.ruler);
  const note = [
    `${say(piece.w)} × ${say(piece.l)}`,
    piece.qty > 1 ? `× ${piece.qty}` : '',
    piece.typical ? WORKSHEET.typicalTag.toLowerCase() : '',
  ]
    .filter(Boolean)
    .join('  ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${piece.name}, ${PART[piece.part]}, ${note}`}
      onPress={() => go('/piece', job, piece.id)}
      style={({ pressed }) => ({
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 7,
        borderTopWidth: 1,
        borderColor: colors.line,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.ink,
          backgroundColor: colors.parts[piece.part],
        }}
      >
        <ChalkMark part={piece.part} color={colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Print as="name">{piece.name}</Print>
        <Print as="fine" tone="chalk">
          {note}
        </Print>
      </View>
      {piece.centre ? <Icon name="target" size={18} color={colors.chalk} /> : null}
      <Icon name="chevronRight" size={16} color={colors.chalk} />
    </Pressable>
  );
}

function Row({
  icon,
  title,
  label,
  note,
  onPress,
}: {
  readonly icon: IconName;
  readonly title: string;
  readonly label: string;
  readonly note: string;
  readonly onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${title === label ? '' : `${title}, `}${note}`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={24} color={colors.chalk} />
      <View style={{ flex: 1 }}>
        <Print as="name">{title}</Print>
        <Print as="fine" tone="chalk">
          {note}
        </Print>
      </View>
      <Icon name="chevronRight" size={16} color={colors.chalk} />
    </Pressable>
  );
}

function StageBlock({ job, ready }: { job: Job; ready: boolean }) {
  const colors = useColors();
  const track = useTrack();
  const { memory } = useShop();
  return (
    <Block>
      <Heading>{WORKSHEET.stage}</Heading>
      <Choices
        name={WORKSHEET.stage}
        value={job.stage}
        onChange={(stage) => {
          if (stage !== job.stage && setStage(job.id, stage))
            track('feature_used', { feature: `stage_${stage}` });
        }}
        options={STAGES.filter((s) => ready || s === 'draft' || s === job.stage).map((stage) => ({
          value: stage,
          label: STAGE[stage],
          mark: <Icon name={STAGE_ICON[stage]} size={15} color={colors.chalk} />,
        }))}
      />
      {job.stage === 'draft' ? null : (
        <Print as="fine" tone="chalk">
          {WORKSHEET.since(STAGE[job.stage], writeDay(job.stageOn))}
        </Print>
      )}
      {job.stage !== 'draft' && memory.answer === null ? <NudgeAsk /> : null}
    </Block>
  );
}

/** Asked once, after a job has been quoted. Either answer is final until Settings says otherwise. */
function NudgeAsk() {
  const [title, note] = WORKSHEET.nudgeAsk;
  return (
    <View style={{ gap: 4 }}>
      <Notice icon="bell" tone="ink">
        {title}
      </Notice>
      <Print as="fine" tone="chalk">
        {note}
      </Print>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
        <ChalkButton label={DO.yes} icon="check" onPress={() => void agree()} />
        <ChalkButton label={DO.no} icon="close" onPress={refuse} />
      </View>
    </View>
  );
}
