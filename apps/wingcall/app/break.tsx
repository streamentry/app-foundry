import { useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { dropItem, moveItem, putItem, tidy } from '../src/domain/programme.ts';
import {
  BREAK_KINDS,
  LIMITS,
  isAct,
  type Break,
  type BreakKind,
  type Recital,
} from '../src/domain/types.ts';
import { BREAK_NAMES } from '../src/domain/words.ts';
import { changeItems, newId } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { ACT, DO, TITLES } from '../src/strings.ts';
import { ask, tell, useLeaveAsk, useOnce } from '../src/ui/ask.ts';
import { Chips, CueButton, Flag, PickChip, PlainButton } from '../src/ui/controls.tsx';
import { Field } from '../src/ui/Field.tsx';
import { BREAK_ICON } from '../src/ui/marks.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { Gone } from '../src/views/Gone.tsx';
import { LengthPicker } from '../src/views/LengthPicker.tsx';

const USUAL: Readonly<Record<BreakKind, number>> = {
  welcome: 180,
  interval: 900,
  awards: 300,
  photo: 240,
};

export default function BreakPage() {
  const { recitalId, id } = useLocalSearchParams<{ recitalId: string; id?: string }>();
  const recital = useStore().recitals.find((r) => r.id === recitalId);
  const old = recital?.items.find((i) => i.id === id);
  if (!recital || recital.run || (id !== undefined && (!old || isAct(old)))) return <Gone />;
  return <Editor recital={recital} old={old && !isAct(old) ? old : undefined} />;
}

function Editor({ recital, old }: { recital: Recital; old: Break | undefined }) {
  const once = useOnce();
  const [first] = useState<Break>(
    () => old ?? { kind: 'interval', id: newId(), title: '', seconds: USUAL.interval },
  );
  const [draft, setDraft] = useState(first);
  const ready = { ...draft, title: tidy(draft.title) };
  const leave = useLeaveAsk(JSON.stringify(ready) !== JSON.stringify(first));
  const at = recital.items.findIndex((i) => i.id === first.id);
  const hides = draft.kind === 'welcome' || draft.kind === 'interval';
  const pick = (kind: BreakKind): void =>
    setDraft((d) => ({
      ...d,
      kind,
      seconds: d.seconds === USUAL[d.kind] ? USUAL[kind] : d.seconds,
    }));
  const save = (): void =>
    once(() => {
      let full = false;
      const same = JSON.stringify(ready) === JSON.stringify(old);
      const done =
        same ||
        changeItems(recital.id, (items) => {
          // A welcome stands at the front, wherever the teacher is in the programme.
          const next =
            !old && ready.kind === 'welcome' && items.length < LIMITS.items
              ? [ready, ...items]
              : putItem(items, ready);
          full = next === null;
          return next;
        });
      if (full) tell([TITLES.newBreak, ACT.full]);
      if (!done) return false;
      leave();
      router.back();
      return true;
    });
  const remove = (): void =>
    ask(ACT.deleteTitle, ACT.deleteBody, DO.delete, () =>
      once(() => {
        if (!changeItems(recital.id, (items) => dropItem(items, first.id))) return false;
        leave();
        router.back();
        return true;
      }),
    );
  const move = (by: 1 | -1) => (): void => {
    changeItems(recital.id, (items) => moveItem(items, first.id, by));
  };
  return (
    <Page foot={<CueButton label={DO.save} icon="save" onPress={save} />}>
      <Stack.Screen options={{ title: old ? TITLES.break : TITLES.newBreak }} />
      <Part>
        <Chips radio>
          {BREAK_KINDS.map((k) => (
            <PickChip
              key={k}
              label={BREAK_NAMES[k]}
              on={draft.kind === k}
              onPress={() => pick(k)}
            />
          ))}
        </Chips>
        <Flag
          icon={BREAK_ICON[draft.kind]}
          shade="pencil"
          words={hides ? ACT.hides : ACT.hidesNot}
        />
      </Part>
      <Part title={ACT.length}>
        <LengthPicker
          seconds={draft.seconds}
          most={LIMITS.breakSeconds}
          presets={[120, 300, 600, 900, 1200]}
          onChange={(seconds) => setDraft((d) => ({ ...d, seconds }))}
        />
      </Part>
      <Field
        label={ACT.breakTitle}
        icon="edit"
        value={draft.title}
        placeholder={BREAK_NAMES[draft.kind]}
        maxLength={LIMITS.title}
        onChangeText={(title) => setDraft((d) => ({ ...d, title }))}
      />
      {old ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <PlainButton label={DO.moveUp} icon="moveUp" off={at <= 0} onPress={move(-1)} />
          <PlainButton
            label={DO.moveDown}
            icon="moveDown"
            off={at >= recital.items.length - 1}
            onPress={move(1)}
          />
          <PlainButton label={DO.delete} icon="delete" shade="late" onPress={remove} />
        </View>
      ) : null}
    </Page>
  );
}
