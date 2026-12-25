import { View } from 'react-native';
import { router } from 'expo-router';
import { change, freshId } from '../keep/change.ts';
import { addStrand, freeLabel, wireOn } from '../model/job.ts';
import type { Face, Job, Way } from '../model/types.ts';
import { Icon } from '@foundry/icons';
import { useColors } from '../ui/look.ts';
import { count } from '../model/words.ts';
import { Button, IconButton, Option, Options } from '../ui/controls.tsx';
import { T } from '../ui/T.tsx';
import { StringMark } from './StringMark.tsx';
import { WayPicker } from './WayPicker.tsx';

/** Choose a string, then tap its modules in the order of the cable. */
export function StringsTray({
  job,
  face,
  way,
  onWay,
  chosen,
  onChoose,
}: {
  readonly job: Job;
  readonly face: Face;
  readonly way: Way;
  readonly onWay: (way: Way) => void;
  readonly chosen: string | null;
  readonly onChoose: (id: string) => void;
}) {
  const p = useColors();
  const strand = job.strands.find((s) => s.id === chosen);
  const add = (): void => {
    const id = freshId();
    const planned = strand?.planned ?? null;
    if (change(job.id, (j, now) => addStrand(j, { id, label: freeLabel(j), planned }, now)))
      onChoose(id);
  };
  if (job.strands.length === 0)
    return (
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="wiring" size={32} color={p.soft} weight="light" />
          <T as="head">No strings yet</T>
        </View>
        <Button look="main" icon="add" label="Add string" onPress={add} />
      </View>
    );
  const have = strand?.path.length ?? 0;
  const goal = strand?.planned ?? null;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <View style={{ flex: 1 }}>
          <T as="head">
            {strand === undefined
              ? 'Choose a string'
              : goal === null
                ? count(have, 'module')
                : `${have} of ${count(goal, 'module')}`}
          </T>
          {strand === undefined ? null : (
            <T as="small" tone="soft">
              Tap modules in cable order. Tap again to take one off.
            </T>
          )}
        </View>
        {strand === undefined ? null : (
          <IconButton
            icon="edit"
            label={`Edit string ${strand.label}`}
            onPress={() =>
              router.push({ pathname: '/string-edit', params: { id: job.id, string: strand.id } })
            }
          />
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Options label="Strings">
            {job.strands.map((s) => (
              <Option
                key={s.id}
                label={s.label}
                spoken={`String ${s.label}, ${count(s.path.length, 'module')}`}
                chosen={s.id === chosen}
                lead={<StringMark look={s.look} />}
                onPress={() => onChoose(s.id)}
              />
            ))}
          </Options>
        </View>
        <IconButton icon="add" label="Add string" onPress={add} />
      </View>
      {strand === undefined ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Button
            icon="becomes"
            label="Run on"
            spoken={`Run string ${strand.label} on from its last module`}
            disabled={have === 0 || (goal !== null && have >= goal)}
            onPress={() => change(job.id, (j, now) => wireOn(j, strand.id, face.id, way, now))}
          />
          <WayPicker way={way} onChange={onWay} />
        </View>
      )}
    </View>
  );
}
