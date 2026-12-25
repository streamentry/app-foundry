import { useState } from 'react';
import { router } from 'expo-router';
import { LIMITS } from '../src/core/check.ts';
import type { Job } from '../src/core/job.ts';
import { editJob } from '../src/shop/acts.ts';
import { useUnsaved } from '../src/ui/ask.ts';
import { Choices, TapeButton, WordField } from '../src/ui/Controls.tsx';
import { Block, Sheet } from '../src/ui/Sheet.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { withJob } from '../src/ui/withJob.tsx';
import { DO, SETTINGS, WORKSHEET } from '../src/words.ts';

function NameAndNote({ job }: { job: Job }) {
  const [name, setName] = useState(job.name);
  const [note, setNote] = useState(job.note);
  const [ruler, setRuler] = useState(job.ruler);
  const release = useUnsaved(name !== job.name || note !== job.note || ruler !== job.ruler);
  const once = useOnce();
  const save = (): void =>
    once(() => {
      if (!editJob(job.id, { name: name.trim(), note, ruler })) return false;
      release();
      router.back();
      return true;
    });
  return (
    <Sheet
      foot={<TapeButton label={DO.save} icon="save" off={name.trim() === ''} onPress={save} />}
    >
      <Block last>
        <WordField
          label={WORKSHEET.rename}
          icon="tag"
          value={name}
          onChangeText={setName}
          maxLength={LIMITS.name}
          returnKeyType="done"
        />
        <WordField
          label={WORKSHEET.note}
          icon="note"
          placeholder={WORKSHEET.noteHint}
          value={note}
          onChangeText={setNote}
          maxLength={LIMITS.note}
          multiline
        />
        <Choices
          name={WORKSHEET.ruler}
          value={ruler}
          onChange={setRuler}
          options={[
            { value: 'inch', label: SETTINGS.inch },
            { value: 'metric', label: SETTINGS.metric },
          ]}
        />
      </Block>
    </Sheet>
  );
}
export default withJob(NameAndNote, false);
