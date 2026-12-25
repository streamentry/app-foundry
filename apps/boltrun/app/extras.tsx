import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { LIMITS } from '../src/core/check.ts';
import { roundUp, writeOrder, orderStep } from '../src/core/grain.ts';
import type { Job } from '../src/core/job.ts';
import { editJob } from '../src/shop/acts.ts';
import { useUnsaved } from '../src/ui/ask.ts';
import { Choices, Steps, SwitchLine, TapeButton } from '../src/ui/Controls.tsx';
import { Heading, Print } from '../src/ui/Print.tsx';
import { Block, Notice, Sheet } from '../src/ui/Sheet.tsx';
import { LengthLine, TapePad } from '../src/ui/TapePad.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { WeltPicture } from '../src/ui/WeltPicture.tsx';
import { withJob } from '../src/ui/withJob.tsx';
import { DO, EXTRAS, PIECE, WORKSHEET } from '../src/words.ts';

type Length = 'length' | 'strip' | 'seam';

function ExtrasEditor({ job }: { job: Job }) {
  const track = useTrack();
  const { ruler } = job;
  const [start] = useState({
    length: job.welt.length,
    strip: job.welt.strip,
    bias: job.welt.bias,
    seam: job.seam,
    waste: job.waste,
    spareRepeat: job.spareRepeat,
  });
  const [draft, setDraft] = useState(start);
  const [open, setOpen] = useState<Length | null>(null);
  const release = useUnsaved(draft !== start);
  const set = (patch: Partial<typeof start>): void => setDraft({ ...draft, ...patch });
  const faults = {
    length: draft.length > LIMITS.welt,
    strip: draft.strip < LIMITS.leastStrip || draft.strip > LIMITS.strip,
    seam: draft.seam > LIMITS.seam,
  };
  const sound = !faults.length && !faults.strip && !faults.seam;
  const once = useOnce();
  const save = (): void =>
    once(() => {
      const { length, strip, bias, seam, waste, spareRepeat } = draft;
      const welt = { length, strip, bias };
      if (!sound || !editJob(job.id, { welt, seam, waste, spareRepeat })) return false;
      track('feature_used', { feature: 'extras_saved' });
      release();
      router.back();
      return true;
    });
  const line = (key: Length, label: string, problem: string, none?: string) => (
    <View style={{ gap: 6 }}>
      <LengthLine
        label={label}
        grains={draft[key]}
        ruler={ruler}
        none={none}
        open={open === key}
        onOpen={() => setOpen(open === key ? null : key)}
      />
      {open === key ? (
        <TapePad ruler={ruler} grains={draft[key]} onChange={(grains) => set({ [key]: grains })} />
      ) : null}
      {faults[key] ? (
        <Notice icon="warning" tone="stop">
          {problem}
        </Notice>
      ) : null}
    </View>
  );
  return (
    <Sheet foot={<TapeButton label={DO.save} icon="save" off={!sound} onPress={save} />}>
      <Block>
        <Heading>{EXTRAS.welt}</Heading>
        <WeltPicture bias={draft.bias} />
        <Choices
          name={EXTRAS.grain}
          value={draft.bias ? 'bias' : 'straight'}
          onChange={(grain) => set({ bias: grain === 'bias' })}
          options={[
            { value: 'bias', label: EXTRAS.bias },
            { value: 'straight', label: EXTRAS.straight },
          ]}
        />
        {line('length', EXTRAS.total, EXTRAS.badWelt, WORKSHEET.noWelt)}
        {draft.length > 0 ? (
          <Print as="fine" tone="chalk">
            {EXTRAS.inYards(writeOrder(roundUp(draft.length, orderStep(ruler)), ruler))}
          </Print>
        ) : null}
        {line('strip', EXTRAS.strip, EXTRAS.badStrip)}
      </Block>
      <Block last>
        <Heading>{EXTRAS.allowances}</Heading>
        {line('seam', EXTRAS.seam, EXTRAS.badSeam)}
        <Steps
          name={EXTRAS.waste}
          value={`${draft.waste}%`}
          less={EXTRAS.less}
          more={EXTRAS.more}
          onLess={draft.waste > 0 ? () => set({ waste: draft.waste - 1 }) : null}
          onMore={draft.waste < LIMITS.waste ? () => set({ waste: draft.waste + 1 }) : null}
        />
        <SwitchLine
          words={job.fabric.repeatV > 0 ? EXTRAS.spare : [EXTRAS.spare[0], PIECE.noMotif]}
          icon="add"
          on={draft.spareRepeat}
          onChange={(spareRepeat) => set({ spareRepeat })}
        />
      </Block>
    </Sheet>
  );
}
export default withJob(ExtrasEditor, false);
