import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { change, freshId } from '../src/keep/change.ts';
import { useJob } from '../src/keep/roofs.ts';
import { keepGear, removeGear } from '../src/model/job.ts';
import { MOST, type Gear } from '../src/model/types.ts';
import { GEAR_KINDS } from '../src/model/valid.ts';
import { GEAR } from '../src/model/words.ts';
import { sure } from '../src/ui/ask.ts';
import { Button, Field, Option, Options } from '../src/ui/controls.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { useAskOnLeave } from '../src/ui/useLeave.ts';
import { Page } from '../src/ui/Page.tsx';

export default function GearEdit() {
  const { id, gear: gearId } = useLocalSearchParams<{ id: string; gear?: string }>();
  const job = useJob(id);
  const known = job?.gear.find((g) => g.id === gearId);
  const [first] = useState<Gear>(
    () => known ?? { id: freshId(), kind: 'inverter', make: '', model: '', serial: '' },
  );
  const [gear, setGear] = useState(first);
  const unsaved = (['kind', 'make', 'model', 'serial'] as const).some((f) => gear[f] !== first[f]);
  const leave = useAskOnLeave(unsaved);
  const back = (): void => {
    leave();
    router.back();
  };
  if (job === undefined || (gearId !== undefined && known === undefined)) return <Gone />;
  const text = (field: 'make' | 'model' | 'serial') => ({
    value: gear[field],
    maxLength: MOST.name,
    onChangeText: (t: string) => setGear((g) => ({ ...g, [field]: t })),
  });
  const save = (): void => {
    const { make, model, serial } = gear;
    const tidy = { ...gear, make: make.trim(), model: model.trim(), serial: serial.trim() };
    if (change(job.id, (j, now) => keepGear(j, tidy, now))) back();
  };
  return (
    <Page>
      <Options label="Kind">
        {GEAR_KINDS.map((k) => (
          <Option
            key={k}
            label={GEAR[k]}
            chosen={gear.kind === k}
            onPress={() => setGear({ ...gear, kind: k })}
          />
        ))}
      </Options>
      <Field label="Make" {...text('make')} />
      <Field label="Model" autoCorrect={false} {...text('model')} />
      <Field label="Serial" code {...text('serial')} />
      <Button look="main" icon="check" label="Save" onPress={save} />
      {known === undefined ? null : (
        <Button
          look="risk"
          icon="delete"
          label="Delete"
          onPress={() =>
            sure('Delete this entry?', 'It is taken off this job.', 'Delete', () => {
              if (change(job.id, (j, now) => removeGear(j, gear.id, now))) back();
            })
          }
        />
      )}
    </Page>
  );
}
