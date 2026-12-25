import { useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { change, refuse } from '../keep/change.ts';
import { modulesOn } from '../model/board.ts';
import { countJob } from '../model/checks.ts';
import {
  cornerRun,
  landNext,
  nextPlace,
  runLeft,
  skipNext,
  startRun,
  takeBack,
  type Step,
} from '../model/run.ts';
import type { Face, Job, Way } from '../model/types.ts';
import { count, inRow, tail } from '../model/words.ts';
import { offerNudges } from '../ui/ask.ts';
import { Button, IconButton } from '../ui/controls.tsx';
import { landed } from '../ui/feel.ts';
import { T } from '../ui/T.tsx';
import { useCount } from '../ui/useCount.ts';
import { SerialEntry } from './SerialEntry.tsx';
import { WayPicker } from './WayPicker.tsx';

const KEPT_STEPS = 50;

/** The fill run: where the next serial goes, the entry, undo and skip. */
export function FillTray({
  job,
  face,
  way,
  onWay,
  onShow,
  onFace,
}: {
  readonly job: Job;
  readonly face: Face;
  readonly way: Way;
  readonly onWay: (way: Way) => void;
  readonly onShow: (key: string) => void;
  readonly onFace: (faceId: string) => void;
}) {
  const tally = useCount();
  const [trail, setTrail] = useState<readonly Step[]>([]);
  const [again, setAgain] = useState(0);
  const next = nextPlace(face);
  const last = trail.at(-1);

  const remember = (step: Step): void => setTrail((t) => [...t, step].slice(-KEPT_STEPS));
  const land = (serial: string): boolean => {
    let step: Step | null = null;
    let after: Face | undefined;
    const saved = change(job.id, (j, now) => {
      const done = landNext(j, face.id, serial, now);
      if (done.ok) {
        step = done.step;
        after = done.job.faces.find((f) => f.id === face.id);
      }
      return done;
    });
    if (!saved || step === null || after === undefined) return false;
    remember(step);
    landed();
    const following = nextPlace(after);
    AccessibilityInfo.announceForAccessibility(
      `${next === null ? '' : inRow(next)}, serial ending ${tail(serial)}. ${following === null ? 'Last place.' : `Next: ${inRow(following)}.`}`,
    );
    if (modulesOn(after).every((m) => m.spot.serial !== '')) {
      tally('face_mapped');
      if (!job.sample) offerNudges();
    }
    return true;
  };
  const skip = (): void => {
    let step: Step | null = null;
    const saved = change(job.id, (j, now) => {
      const done = skipNext(j, face.id, now);
      if (done.ok) step = done.step;
      return done;
    });
    if (saved && step !== null) remember(step);
  };
  const undo = (): void => {
    if (last === undefined) return;
    setTrail((t) => t.slice(0, -1));
    if (change(job.id, (j, now) => takeBack(j, last, now))) setAgain((n) => n + 1);
  };
  const restart = (to: Way): void => {
    onWay(to);
    const from = next ?? face.run?.from;
    if (from !== undefined) change(job.id, (j, now) => startRun(j, face.id, from, to, now));
  };

  const empty = modulesOn(face).filter((m) => m.spot.serial === '');
  const { modules, mapped } = countJob(job);
  const other = job.faces.find(
    (f) => f.id !== face.id && modulesOn(f).some((m) => m.spot.serial === ''),
  );

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <T as="head">{next === null ? 'No place left here' : `Next: ${inRow(next)}`}</T>
          <T as="small" tone="soft">
            {next === null
              ? `${mapped} of ${count(modules, 'module')} mapped on this job`
              : `${runLeft(face)} left on this walk`}
          </T>
        </View>
        <IconButton
          icon="undo"
          label="Undo last serial"
          disabled={last === undefined}
          onPress={undo}
        />
        <IconButton icon="skip" label="Skip this place" disabled={next === null} onPress={skip} />
      </View>
      {next !== null ? (
        <SerialEntry
          job={job}
          face={face}
          place={next}
          again={again}
          verb="Place"
          onSerial={land}
          onShow={onShow}
        />
      ) : empty.length > 0 ? (
        <Button
          look="main"
          icon="becomes"
          label="Fill the rest"
          spoken={`Fill the rest: ${count(empty.length, 'empty place')} on this face`}
          onPress={() => change(job.id, (j, now) => cornerRun(j, face.id, way, now))}
        />
      ) : other !== undefined ? (
        <Button
          look="main"
          icon="becomes"
          label="Next face"
          spoken={`Next face: ${other.name}`}
          onPress={() => onFace(other.id)}
        />
      ) : null}
      <WayPicker way={way} onChange={restart} />
    </View>
  );
}
/** Starts a run where somebody tapped. */
export const beginAt = (job: Job, face: Face, row: number, col: number, way: Way): boolean =>
  face.spots[row * face.cols + col]?.off === true
    ? refuse('no-module')
    : change(job.id, (j, now) => startRun(j, face.id, { row, col }, way, now));
