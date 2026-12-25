import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StringMark } from '../src/board/StringMark.tsx';
import { change } from '../src/keep/change.ts';
import { useJob } from '../src/keep/roofs.ts';
import { editStrand, removeStrand } from '../src/model/job.ts';
import { MOST } from '../src/model/types.ts';
import { count } from '../src/model/words.ts';
import { sure } from '../src/ui/ask.ts';
import { Button, Field, Stepper } from '../src/ui/controls.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { useAskOnLeave } from '../src/ui/useLeave.ts';
import { Page } from '../src/ui/Page.tsx';
import { T } from '../src/ui/T.tsx';

const MOST_PLANNED = 60;

export default function StringEdit() {
  const { id, string } = useLocalSearchParams<{ id: string; string: string }>();
  const job = useJob(id);
  const strand = job?.strands.find((s) => s.id === string);
  const [label, setLabel] = useState(strand?.label ?? '');
  const [planned, setPlanned] = useState(strand?.planned ?? 0);
  const leave = useAskOnLeave(
    strand !== undefined && (label !== strand.label || planned !== (strand.planned ?? 0)),
  );
  if (job === undefined || strand === undefined) return <Gone />;

  const back = (): void => {
    leave();
    router.back();
  };
  const save = (): void => {
    const patch = { label, planned: planned === 0 ? null : planned };
    if (change(job.id, (j, now) => editStrand(j, strand.id, patch, now))) back();
  };
  const remove = (): void =>
    sure('Delete this string?', 'The modules and their serials stay on the map.', 'Delete', () => {
      if (change(job.id, (j, now) => removeStrand(j, strand.id, now))) back();
    });
  return (
    <Page>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <StringMark look={strand.look} size={40} />
        <T as="head">{count(strand.path.length, 'module')}</T>
      </View>
      <Field
        label="Label"
        value={label}
        onChangeText={setLabel}
        maxLength={MOST.label}
        autoCorrect={false}
      />
      <Stepper
        label="Modules planned"
        value={planned}
        least={0}
        most={Math.max(MOST_PLANNED, planned)}
        unset="Open"
        onChange={setPlanned}
      />
      <Button look="main" icon="check" label="Save string" onPress={save} />
      <Button look="risk" icon="delete" label="Delete string" onPress={remove} />
    </Page>
  );
}
