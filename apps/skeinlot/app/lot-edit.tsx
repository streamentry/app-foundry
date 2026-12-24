import { useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { heldOnLot, isAmount, MAX_TENTHS, removeLot, saveLot } from '../src/domain/stash.ts';
import { change, newId } from '../src/state/act.ts';
import { useKept } from '../src/state/keep.ts';
import { ALERT, DO, LOT } from '../src/strings.ts';
import { Band } from '../src/ui/Band.tsx';
import { confirm } from '../src/ui/confirm.ts';
import { Gone } from '../src/ui/Gone.tsx';
import { dyeLotOf, LotFields, lotIsNamed, type LotDraft } from '../src/ui/LotFields.tsx';
import { Aside, Page } from '../src/ui/Page.tsx';
import { MainButton, SoftButton } from '../src/ui/press.tsx';
import { useLeaveGuard } from '../src/ui/useLeaveGuard.ts';
import { useOnce } from '../src/ui/useOnce.ts';
import { Words } from '../src/ui/Words.tsx';

/** `add` comes from the shopping list: whole skeins just bought, already counted in but not saved. */
export default function LotEditor() {
  const { yarnId, id, add } = useLocalSearchParams<{ yarnId: string; id?: string; add?: string }>();
  const { stash } = useKept();
  // As it was on arrival: saving or deleting must not turn this page into "not here any more" while it slides away.
  const [yarn] = useState(() => stash.yarns.find((y) => y.id === yarnId));
  const [lot] = useState(() => stash.lots.find((l) => l.id === id));
  const [first] = useState<LotDraft>(() => {
    const bought = /^\d{1,4}$/.test(add ?? '') ? Number(add) * 10 : 0;
    const onHand = Math.min(MAX_TENTHS, (lot?.onHand ?? (bought > 0 ? 0 : 10)) + bought);
    return {
      dyeLot: lot?.dyeLot ?? '',
      lost: lot !== undefined && lot.dyeLot.trim() === '',
      onHand,
    };
  });
  const [draft, setDraft] = useState(first);
  const [freshId] = useState(newId);
  const once = useOnce();
  // Skeins that came with the page are not saved yet either.
  const leave = useLeaveGuard(draft !== first || add !== undefined);
  if (!yarn || (id !== undefined && !lot)) return <Gone />;

  const held = lot ? heldOnLot(stash, lot.id) : 0;
  const store = (): void => {
    const { onHand } = draft;
    if (!isAmount(onHand)) return;
    const base = lot ?? { id: freshId, yarnId: yarn.id, createdAt: Date.now() };
    if (!once(() => change((s) => saveLot(s, { ...base, dyeLot: dyeLotOf(draft), onHand }))))
      return;
    leave();
    router.back();
  };
  const drop = (): void => {
    if (!lot) return;
    confirm(ALERT.deleteLot(lot.dyeLot, lot.onHand), DO.deleteLot, () => {
      if (!once(() => change((s) => removeLot(s, lot.id)))) return;
      leave();
      router.back();
    });
  };
  return (
    <Page
      foot={
        <MainButton
          label={DO.saveLot}
          icon="save"
          onPress={store}
          disabled={!lotIsNamed(draft) || draft.onHand === null}
        />
      }
    >
      <Stack.Screen options={{ title: lot ? LOT.editTitle : LOT.newTitle }} />
      <Aside>
        <Words set="name">{yarn.name}</Words>
        {yarn.colour.trim() ? <Words set="color">{yarn.colour}</Words> : null}
        {held > 0 ? (
          <Words set="small" tone="soft">
            {LOT.heldNow(held)}
          </Words>
        ) : null}
      </Aside>
      <Band gap={16}>
        <LotFields
          draft={draft}
          onChange={setDraft}
          shade={yarn.shade}
          gramsPerSkein={yarn.gramsPerSkein}
          needed
        />
      </Band>
      {lot ? (
        <Aside>
          <SoftButton tone="short" label={DO.deleteLot} icon="delete" onPress={drop} />
        </Aside>
      ) : null}
    </Page>
  );
}
