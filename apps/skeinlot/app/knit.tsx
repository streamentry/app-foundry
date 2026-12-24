import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { isAmount, knitUp, saveProject } from '../src/domain/stash.ts';
import type { Tenths } from '../src/domain/types.ts';
import { change } from '../src/state/act.ts';
import { useKept } from '../src/state/keep.ts';
import { DO, USE } from '../src/strings.ts';
import { Band } from '../src/ui/Band.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { Aside, Page } from '../src/ui/Page.tsx';
import { MainButton } from '../src/ui/press.tsx';
import { SkeinPicker } from '../src/ui/SkeinPicker.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { Words } from '../src/ui/Words.tsx';

/** Moves held yarn into the project, knitted or crocheted: off the shelf, out of the hold, counted as used. */
export default function KnitUp() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stash } = useKept();
  // As it was on arrival: saving or deleting must not turn this page into "not here any more" while it slides away.
  const [{ hold, need, lot, yarn }] = useState(() => {
    const held = stash.holds.find((h) => h.id === id);
    const wanted = stash.needs.find((n) => n.id === held?.needId);
    return {
      hold: held,
      need: wanted,
      lot: stash.lots.find((l) => l.id === held?.lotId),
      yarn: stash.yarns.find((y) => y.id === wanted?.yarnId),
    };
  });
  const [amount, setAmount] = useState<Tenths | null>(Math.min(10, hold?.amount ?? 0));
  const once = useOnce();
  if (!hold || !need || !lot || !yarn) return <Gone />;

  const store = (): void => {
    if (!isAmount(amount)) return;
    const work = (): boolean =>
      change(
        (s) => {
          const knitted = knitUp(s, hold.id, amount);
          if (!knitted.ok) return knitted;
          // Using it is what makes a planned project one in the making.
          const project = knitted.stash.projects.find((p) => p.id === need.projectId);
          return project?.status === 'planned'
            ? saveProject(knitted.stash, { ...project, status: 'making' })
            : knitted;
        },
        { projectId: need.projectId },
      );
    if (once(work)) router.back();
  };
  return (
    <Page
      foot={
        <MainButton
          label={DO.saveUse}
          icon="save"
          onPress={store}
          disabled={amount === null || amount === 0}
        />
      }
    >
      <Aside>
        <Words set="title" accessibilityRole="header">
          {USE.question}
        </Words>
        <Words set="name">{yarn.name}</Words>
        <Words tone="soft">{USE.from(hold.amount, lot.dyeLot)}</Words>
      </Aside>
      <Band>
        <SkeinPicker
          label={USE.label}
          value={amount}
          onChange={setAmount}
          most={hold.amount}
          shade={yarn.shade}
        />
      </Band>
    </Page>
  );
}
