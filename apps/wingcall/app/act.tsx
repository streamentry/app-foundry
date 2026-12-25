import { useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  blankAct,
  dropItem,
  moveItem,
  putItem,
  splitNames,
  tidy,
} from '../src/domain/programme.ts';
import { pairSeconds } from '../src/domain/timeline.ts';
import { LIMITS, NEEDS, isAct, type Act, type House, type Recital } from '../src/domain/types.ts';
import { NEED_NAMES } from '../src/domain/words.ts';
import { changeItems, newId } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { ACT, DO, TITLES, shortLength, spokenLength } from '../src/strings.ts';
import { ask, tell, useLeaveAsk, useOnce } from '../src/ui/ask.ts';
import { Chips, CueButton, PickChip, PlainButton, Steps, SwitchLine } from '../src/ui/controls.tsx';
import { Field } from '../src/ui/Field.tsx';
import { useGel } from '../src/ui/look.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Gone } from '../src/views/Gone.tsx';
import { LengthPicker } from '../src/views/LengthPicker.tsx';

export default function ActPage() {
  const { recitalId, id } = useLocalSearchParams<{ recitalId: string; id?: string }>();
  const { recitals, house } = useStore();
  const recital = recitals.find((r) => r.id === recitalId);
  const old = recital?.items.find((i) => i.id === id);
  if (!recital || recital.run || (id !== undefined && !(old && isAct(old)))) return <Gone />;
  return <Editor recital={recital} house={house} old={old && isAct(old) ? old : undefined} />;
}

function Editor({ recital, house, old }: { recital: Recital; house: House; old: Act | undefined }) {
  const once = useOnce();
  const gel = useGel(house);
  const [first] = useState(() => old ?? blankAct(newId(), recital.items, house));
  const [draft, setDraft] = useState(first);
  const [who, setWho] = useState(first.performers.join(', '));
  const [tried, setTried] = useState(false);
  const change = (patch: Partial<Act>): void => setDraft((d) => ({ ...d, ...patch }));
  const performers = splitNames(who);
  const ready: Act = {
    ...draft,
    performers,
    accompanist: tidy(draft.accompanist),
    piece: tidy(draft.piece),
    composer: tidy(draft.composer),
  };
  const leave = useLeaveAsk(JSON.stringify(ready) !== JSON.stringify(first));
  const nobody = performers.length === 0 && ready.piece === '';
  const crowd = performers.length > LIMITS.performers;
  const long = performers.some((n) => n.length > LIMITS.name);
  const trouble = crowd ? ACT.whoMany : long ? ACT.whoLong : nobody ? ACT.whoMissing : null;
  const at = recital.items.findIndex((i) => i.id === first.id);
  const usual = pairSeconds(house, first.setupId, draft.setupId);

  const save = (): void => {
    setTried(true);
    // The field may be far up the page by now, so it is said here as well.
    if (trouble) return tell([DO.save, trouble]);
    once(() => {
      let full = false;
      const same = JSON.stringify(ready) === JSON.stringify(old);
      const done =
        same ||
        changeItems(recital.id, (items) => {
          const next = putItem(items, ready);
          full = next === null;
          return next;
        });
      if (full) tell([TITLES.newAct, ACT.full]);
      if (!done) return false;
      leave();
      router.back();
      return true;
    });
  };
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
      <Stack.Screen options={{ title: old ? TITLES.act : TITLES.newAct }} />
      <Part>
        <Field
          label={ACT.who}
          icon="people"
          value={who}
          placeholder={ACT.whoPlaceholder}
          hint={ACT.whoHint}
          maxLength={LIMITS.performers * LIMITS.name}
          autoCapitalize="words"
          autoCorrect={false}
          autoFocus={!old}
          trouble={tried || crowd || long ? trouble : null}
          onChangeText={setWho}
        />
        <Field
          label={ACT.piece}
          icon="music"
          value={draft.piece}
          placeholder={ACT.piecePlaceholder}
          maxLength={LIMITS.title}
          onChangeText={(piece) => change({ piece })}
        />
        <Field
          label={ACT.composer}
          icon="edit"
          value={draft.composer}
          placeholder={ACT.composerPlaceholder}
          maxLength={LIMITS.title}
          autoCapitalize="words"
          autoCorrect={false}
          onChangeText={(composer) => change({ composer })}
        />
      </Part>
      <Part title={ACT.length}>
        <SwitchLine
          icon="clock"
          label={ACT.unknown}
          note={ACT.unknownNote}
          on={draft.seconds === null}
          onChange={(unknown) => change({ seconds: unknown ? null : house.rules.guess })}
        />
        <LengthPicker
          seconds={draft.seconds ?? house.rules.guess}
          known={draft.seconds !== null}
          most={LIMITS.actSeconds}
          presets={[60, 120, 180, 300]}
          onChange={(seconds) => change({ seconds })}
        />
      </Part>
      <Part title={ACT.setup}>
        <Chips radio>
          {house.setups.map((s) => (
            <PickChip
              key={s.id}
              label={s.name}
              tint={gel(s.id)}
              on={draft.setupId === s.id}
              onPress={() => change({ setupId: s.id })}
            />
          ))}
        </Chips>
        <Field
          label={ACT.accompanist}
          icon="person"
          value={draft.accompanist}
          placeholder={ACT.accompanistPlaceholder}
          maxLength={LIMITS.name}
          autoCapitalize="words"
          autoCorrect={false}
          onChangeText={(accompanist) => change({ accompanist })}
        />
      </Part>
      <Part title={ACT.needs}>
        <Chips>
          {NEEDS.map((n) => {
            const on = draft.needs.includes(n);
            return (
              <PickChip
                key={n}
                role="checkbox"
                label={NEED_NAMES[n]}
                on={on}
                onPress={() =>
                  change({ needs: on ? draft.needs.filter((x) => x !== n) : [...draft.needs, n] })
                }
              />
            );
          })}
        </Chips>
      </Part>
      <Part title={ACT.more}>
        <SwitchLine
          icon="pin"
          label={ACT.pinned}
          note={ACT.pinnedNote}
          on={draft.pinned}
          onChange={(pinned) => change({ pinned })}
        />
        <SwitchLine
          icon="swap"
          label={ACT.change}
          note={ACT.changeNote}
          on={draft.change !== null}
          onChange={(on) => change({ change: on ? usual : null })}
        />
        {draft.change === null ? null : (
          <Steps
            label={ACT.change}
            value={shortLength(draft.change)}
            spoken={spokenLength(draft.change)}
            low={draft.change <= 0}
            high={draft.change >= LIMITS.changeSeconds}
            onStep={(by) =>
              change({
                change: Math.min(LIMITS.changeSeconds, Math.max(0, (draft.change ?? 0) + by * 5)),
              })
            }
          />
        )}
        <SwitchLine
          icon="sort"
          label={ACT.level}
          note={ACT.levelNote}
          on={draft.level !== null}
          onChange={(on) => change({ level: on ? 1 : null })}
        />
        {draft.level === null ? null : (
          <Steps
            label={ACT.level}
            value={String(draft.level)}
            low={draft.level <= 1}
            high={draft.level >= 12}
            onStep={(by) => change({ level: Math.min(12, Math.max(1, (draft.level ?? 1) + by)) })}
          />
        )}
      </Part>
      {old ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <PlainButton label={DO.moveUp} icon="moveUp" off={at <= 0} onPress={move(-1)} />
          <PlainButton
            label={DO.moveDown}
            icon="moveDown"
            off={at >= recital.items.length - 1}
            onPress={move(1)}
          />
          <Say as="band" shade="pencil" accessibilityLiveRegion="polite">
            {`${at + 1} / ${recital.items.length}`}
          </Say>
          <PlainButton label={DO.delete} icon="delete" shade="late" onPress={remove} />
        </View>
      ) : null}
    </Page>
  );
}
