import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { MiniRoof } from '../src/board/MiniRoof.tsx';
import { change, freshId } from '../src/keep/change.ts';
import { useJob } from '../src/keep/roofs.ts';
import { BARE, spotAt } from '../src/model/board.ts';
import { addFace, editFace, removeFace, sizeFace, wiredBeyond } from '../src/model/job.ts';
import { MOST, type Face } from '../src/model/types.ts';
import { count } from '../src/model/words.ts';
import { sure, sureOfSize } from '../src/ui/ask.ts';
import { Button, Field, Option, Options, Stepper } from '../src/ui/controls.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { useColors } from '../src/ui/look.ts';
import { useAskOnLeave } from '../src/ui/useLeave.ts';
import { Page } from '../src/ui/Page.tsx';
import { T } from '../src/ui/T.tsx';

const SIDES = ['South', 'East', 'West', 'North'] as const;
const FIRST = { rows: 3, cols: 6 };

export default function FaceEdit() {
  const p = useColors();
  const { id, face: faceId } = useLocalSearchParams<{ id: string; face?: string }>();
  const job = useJob(id);
  const face = job?.faces.find((f) => f.id === faceId);
  const free = SIDES.find((s) => !job?.faces.some((f) => f.name.toLowerCase() === s.toLowerCase()));
  const [name, setName] = useState(face?.name ?? free ?? '');
  const [rows, setRows] = useState(face?.rows ?? FIRST.rows);
  const [cols, setCols] = useState(face?.cols ?? FIRST.cols);
  const [lay, setLay] = useState<Face['lay']>(face?.lay ?? 'portrait');
  // A new face starts as a proposal: leaving it unsaved loses nothing that was thought about.
  const leave = useAskOnLeave(
    face !== undefined &&
      (name !== face.name || rows !== face.rows || cols !== face.cols || lay !== face.lay),
  );
  if (job === undefined || (faceId !== undefined && face === undefined)) return <Gone />;

  const spots = Array.from({ length: rows * cols }, (_, i) =>
    face === undefined
      ? BARE
      : (spotAt(face, { row: Math.floor(i / cols), col: i % cols }) ?? BARE),
  );
  const drawn: Face = { id: 'new', name, rows, cols, lay, spots, run: null };
  const save = (): void => {
    if (face === undefined) {
      const fresh = freshId();
      if (change(job.id, (j, now) => addFace(j, { id: fresh, name, rows, cols, lay }, now)))
        router.dismissTo({ pathname: '/roof', params: { id: job.id, face: fresh } });
      return;
    }
    sureOfSize(wiredBeyond(job, face.id, rows, cols), () => {
      const saved = change(job.id, (j, now) => {
        const sized = sizeFace(j, face.id, rows, cols, now);
        return sized.ok ? editFace(sized.job, face.id, { name, lay }, now) : sized;
      });
      if (!saved) return;
      leave();
      router.back();
    });
  };
  const remove = (): void => {
    if (face === undefined) return;
    sure('Delete this face?', 'Every serial on it goes with it.', 'Delete', () => {
      if (!change(job.id, (j, now) => removeFace(j, face.id, now))) return;
      leave();
      router.dismissTo({ pathname: '/roof', params: { id: job.id } });
    });
  };
  return (
    <Page>
      <View style={{ minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <MiniRoof face={drawn} box={170} />
        <T as="code">{count(spots.filter((s) => !s.off).length, 'module')}</T>
      </View>
      <Options label="Side of the roof">
        {SIDES.map((side) => (
          <Option key={side} label={side} chosen={name === side} onPress={() => setName(side)} />
        ))}
      </Options>
      <Field label="Name of this face" value={name} onChangeText={setName} maxLength={MOST.name} />
      <View>
        <Stepper label="Rows" value={rows} least={1} most={MOST.rows} onChange={setRows} />
        <Stepper label="Columns" value={cols} least={1} most={MOST.cols} onChange={setCols} />
      </View>
      <Options label="How the modules lie">
        {(['portrait', 'landscape'] as const).map((way) => (
          <Option
            key={way}
            label={way === 'portrait' ? 'Upright' : 'Lying'}
            chosen={lay === way}
            lead={<Icon name={way === 'portrait' ? 'upright' : 'lying'} size={20} color={p.ink} />}
            onPress={() => setLay(way)}
          />
        ))}
      </Options>
      <Button look="main" icon="check" label="Save face" onPress={save} />
      {face === undefined ? null : (
        <Button look="risk" icon="delete" label="Delete face" onPress={remove} />
      )}
    </Page>
  );
}
