import { useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { sayLength, writeLength, writeOrder } from '../src/core/grain.ts';
import {
  compare,
  type GoodEstimate,
  type Job,
  type NumberedSpot,
  type Piece,
} from '../src/core/job.ts';
import type { Run } from '../src/core/layout.ts';
import type { Patch } from '../src/core/welt.ts';
import { linesOf, motifsOf } from '../src/core/rollview.ts';
import { nameOfSpot, pieceNames, TOPS, turnNote } from '../src/core/sheet.ts';
import { editJob } from '../src/shop/acts.ts';
import { ChalkMark } from '../src/ui/ChalkMark.tsx';
import { Choices, IconButton } from '../src/ui/Controls.tsx';
import { EmptyRoll } from '../src/ui/EmptyRoll.tsx';
import { useColors, useSides } from '../src/ui/looks.ts';
import { Print } from '../src/ui/Print.tsx';
import { RollTable, type RollHandle } from '../src/ui/RollTable.tsx';
import { Block, Foot, Notice, Sheet } from '../src/ui/Sheet.tsx';
import { withJob } from '../src/ui/withJob.tsx';
import { HOLD, ROLL, RUN, WORKSHEET } from '../src/words.ts';

function RollPage({ job }: { job: Job }) {
  const colors = useColors();
  const sides = useSides();
  const track = useTrack();
  const table = useRef<RollHandle>(null);
  const [view, setView] = useState<'drawing' | 'list'>('drawing');
  const [picked, setPicked] = useState<number | null>(null);
  const { chosen, other } = compare(job);
  const pieces = useMemo(() => pieceNames(job), [job]);
  if (!chosen.ok || chosen.order === 0)
    return (
      <Sheet>
        <Block last>
          <EmptyRoll icon="refuse" words={[WORKSHEET.stuck, WORKSHEET.stuckHelp]} />
        </Block>
      </Sheet>
    );
  const length = Math.max(chosen.order, chosen.end + chosen.welt.extra);
  const spot = chosen.spots.find((s) => s.number === picked) ?? null;
  const total = (run: 'up' | 'railroad'): string => {
    const e = run === chosen.run ? chosen : other;
    return e?.ok ? writeOrder(e.order, job.ruler) : WORKSHEET.noFit;
  };
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.table }}>
      <View style={[sides, { gap: 8, paddingBottom: 10 }]}>
        {other ? (
          <Choices
            name={WORKSHEET.runs}
            value={chosen.run}
            onChange={(run) => {
              if (run === chosen.run || !editJob(job.id, { run })) return;
              setPicked(null);
              track('feature_used', { feature: 'run_switched' });
            }}
            options={(['up', 'railroad'] as const).map((run) => ({
              value: run,
              label: `${RUN[run]}: ${total(run)}`,
            }))}
          />
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
          <Choices
            name={ROLL.view}
            value={view}
            onChange={setView}
            options={[
              {
                value: 'drawing',
                label: ROLL.drawing,
                mark: <Icon name="area" size={15} color={colors.chalk} />,
              },
              {
                value: 'list',
                label: ROLL.list,
                mark: <Icon name="list" size={15} color={colors.chalk} />,
              },
            ]}
          />
          <View style={{ flex: 1 }} />
          {view === 'drawing' ? (
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon="zoomOut"
                label={ROLL.zoomOut}
                onPress={() => table.current?.zoomBy(1 / 1.6)}
              />
              <IconButton
                icon="zoomIn"
                label={ROLL.zoomIn}
                onPress={() => table.current?.zoomBy(1.6)}
              />
              <IconButton icon="fit" label={ROLL.fit} onPress={() => table.current?.fit()} />
            </View>
          ) : null}
        </View>
      </View>
      {view === 'drawing' ? (
        <>
          <RollTable
            key={chosen.run}
            ref={table}
            ruler={job.ruler}
            cloth={job.fabric}
            length={length}
            estimate={chosen}
            pieces={pieces}
            picked={picked}
            onPick={(s) => {
              setPicked(s.number === picked ? null : s.number);
              Haptics.selectionAsync().catch(() => undefined);
            }}
            describe={(s) => describe(job, s, pieces.get(s.cutId), chosen.run)}
          />
          <Foot>
            {spot ? (
              <Asked job={job} spot={spot} piece={pieces.get(spot.cutId)} run={chosen.run} />
            ) : (
              <Legend job={job} e={chosen} length={length} />
            )}
          </Foot>
        </>
      ) : (
        <Listed
          job={job}
          estimate={chosen}
          pieces={pieces}
          onPick={(s) => {
            setPicked(s.number);
            setView('drawing');
          }}
        />
      )}
    </GestureHandlerRootView>
  );
}
export default withJob(RollPage);

function describe(job: Job, spot: NumberedSpot, piece: Piece | undefined, run: Run): string {
  if (!piece) return String(spot.number);
  const say = (g: number): string => sayLength(g, job.ruler);
  return `${spot.number}, ${nameOfSpot(spot, piece)}, ${say(spot.w)} by ${say(spot.h)}, ${ROLL.at(say(spot.y), say(spot.x))}. ${reason(spot, run)}`;
}
/** Why it lies there, and first of all if it lies otherwise than the rest. */
function reason(spot: NumberedSpot, run: Run): string {
  const turned = turnNote(spot, run);
  return `${turned ? `${turned}. ` : ''}${HOLD[spot.hold]}`;
}

function Asked({
  job,
  spot,
  piece,
  run,
}: {
  readonly job: Job;
  readonly spot: NumberedSpot;
  readonly piece: Piece | undefined;
  readonly run: Run;
}) {
  const colors = useColors();
  if (!piece) return null;
  const say = (g: number): string => writeLength(g, job.ruler);
  return (
    <View accessibilityLiveRegion="polite" style={{ flex: 1, flexDirection: 'row', gap: 12 }}>
      <View
        style={{
          width: 40,
          height: 40,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.ink,
          backgroundColor: colors.parts[piece.part],
        }}
      >
        <ChalkMark part={piece.part} color={colors.ink} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Print as="name">{`${spot.number}. ${nameOfSpot(spot, piece)}, ${say(spot.w)} × ${say(spot.h)}`}</Print>
        <Print as="fine" tone="chalk">
          {ROLL.at(say(spot.y), say(spot.x))}
        </Print>
        <Print>{reason(spot, run)}</Print>
      </View>
    </View>
  );
}

function Legend({ job, e, length }: { job: Job; e: GoodEstimate; length: number }) {
  const colors = useColors();
  const crowded = linesOf(job.fabric, length) === null || motifsOf(job.fabric, length) === null;
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, direction: 'ltr' }}>
        <View style={{ transform: [{ rotate: e.run === 'up' ? '0deg' : '-90deg' }] }}>
          <Icon name="directionUp" size={20} color={colors.ink} />
        </View>
        <Print as="name">{TOPS[e.run]}</Print>
      </View>
      {job.fabric.repeatV + job.fabric.repeatH > 0 && !crowded ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {job.fabric.repeatV > 0 ? (
            <>
              <View style={{ width: 22, height: 1, backgroundColor: colors.chalk }} />
              <Print as="fine">{ROLL.repeat}</Print>
            </>
          ) : null}
          {job.fabric.repeatV > 0 && job.fabric.repeatH > 0 ? (
            <>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  borderWidth: 1.2,
                  borderColor: colors.chalk,
                }}
              />
              <Print as="fine">{ROLL.motif}</Print>
            </>
          ) : null}
        </View>
      ) : null}
      <Print as="fine" tone="chalk">
        {`${crowded ? ROLL.hidden : ROLL.touch} ${ROLL.free(e.freePercent)}.`}
      </Print>
    </View>
  );
}

type Line = { readonly key: string; readonly spot?: NumberedSpot; readonly patch?: Patch };
/** The same roll in words, in cutting order. */
function Listed({
  job,
  estimate,
  pieces,
  onPick,
}: {
  readonly job: Job;
  readonly estimate: GoodEstimate;
  readonly pieces: ReadonlyMap<string, Piece>;
  /** Shows the piece on the drawing. */
  readonly onPick: (spot: NumberedSpot) => void;
}) {
  const colors = useColors();
  const sides = useSides();
  const say = (g: number): string => writeLength(g, job.ruler);
  const lines: Line[] = [
    ...estimate.spots.map((spot) => ({ key: `s${spot.number}`, spot })),
    ...estimate.welt.patches.map((patch, i) => ({ key: `w${i}`, patch })),
  ];
  return (
    <FlashList
      data={lines}
      keyExtractor={(l) => l.key}
      ListHeaderComponent={
        <View style={[sides, { paddingBottom: 10 }]}>
          <Notice icon="directionUp">{TOPS[estimate.run]}</Notice>
        </View>
      }
      renderItem={({ item: { spot, patch } }) => {
        const piece = spot && pieces.get(spot.cutId);
        const title = spot && piece ? `${spot.number}. ${nameOfSpot(spot, piece)}` : ROLL.welt;
        const size = spot
          ? `${say(spot.w)} × ${say(spot.h)}`
          : patch
            ? ROLL.strips(patch.strips.length, patch.bias)
            : '';
        const box = spot ?? patch;
        return (
          <Pressable
            accessible
            disabled={!spot}
            onPress={() => spot && onPick(spot)}
            accessibilityRole={spot ? 'button' : 'text'}
            accessibilityLabel={
              spot
                ? describe(job, spot, piece, estimate.run)
                : `${title}, ${size}${box ? `, ${ROLL.at(say(box.y), say(box.x))}` : ''}`
            }
            style={[
              sides,
              {
                flexDirection: 'row',
                gap: 12,
                paddingVertical: 10,
                borderTopWidth: 1,
                borderColor: colors.line,
              },
            ]}
          >
            <View
              style={{
                width: 34,
                height: 34,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderStyle: spot ? 'solid' : 'dashed',
                borderColor: colors.ink,
                backgroundColor: piece ? colors.parts[piece.part] : `${colors.tape}66`,
              }}
            >
              {piece ? <ChalkMark part={piece.part} size={14} color={colors.ink} /> : null}
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Print as="name">{`${title}, ${size}`}</Print>
              {box ? (
                <Print as="fine" tone="chalk">
                  {ROLL.at(say(box.y), say(box.x))}
                </Print>
              ) : null}
              {spot && (spot.hold !== 'free' || turnNote(spot, estimate.run)) ? (
                <Print as="fine">{reason(spot, estimate.run)}</Print>
              ) : null}
            </View>
          </Pressable>
        );
      }}
    />
  );
}
