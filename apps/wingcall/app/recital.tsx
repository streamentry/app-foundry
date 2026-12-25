import { useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { clock, targetSpan } from '../src/domain/clock.ts';
import { addDays, dayOf, minuteOf, momentOf } from '../src/domain/days.ts';
import { tidy } from '../src/domain/programme.ts';
import { LIMITS, type Recital } from '../src/domain/types.ts';
import { dateText } from '../src/services/files.ts';
import { copyRecital, newId, putRecital, removeRecital } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { DO, RECITAL, TITLES } from '../src/strings.ts';
import { ask, tell, useLeaveAsk, useOnce } from '../src/ui/ask.ts';
import { CueButton, PlainButton, SwitchLine } from '../src/ui/controls.tsx';
import { Field } from '../src/ui/Field.tsx';
import { useH24 } from '../src/ui/look.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { WhenField } from '../src/ui/WhenField.tsx';
import { Gone } from '../src/views/Gone.tsx';

const blank = (): Recital => ({
  id: newId(),
  name: '',
  date: addDays(dayOf(new Date()), 14),
  start: 15 * 60,
  target: null,
  venue: '',
  items: [],
  run: null,
  sample: false,
});

export default function EditRecital() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const old = useStore().recitals.find((r) => r.id === id);
  return id !== undefined && !old ? <Gone /> : <Editor old={old} />;
}

function Editor({ old }: { old: Recital | undefined }) {
  const h24 = useH24();
  const once = useOnce();
  const [first] = useState(() => old ?? blank());
  const [draft, setDraft] = useState(first);
  const [tried, setTried] = useState(false);
  const change = (patch: Partial<Recital>): void => setDraft((d) => ({ ...d, ...patch }));
  const leave = useLeaveAsk(JSON.stringify(draft) !== JSON.stringify(first));
  const { date, start, target } = draft;
  const nameless = tidy(draft.name) === '';
  const odd = target !== null && targetSpan(start, target) === null;
  // A recital that was run keeps the moment it is measured from.
  const ran = old !== undefined && old.run !== null;

  const ready = { ...draft, name: tidy(draft.name), venue: tidy(draft.venue) };
  /** Says what is missing also when its field has scrolled away. */
  const sound = (): boolean => {
    setTried(true);
    if (nameless) tell([DO.save, RECITAL.nameMissing]);
    else if (odd) tell([DO.save, RECITAL.targetOdd]);
    return !nameless && !odd;
  };
  const save = (): void => {
    if (!sound()) return;
    once(() => {
      if (!putRecital(ready)) return false;
      leave();
      if (old) router.back();
      else router.replace({ pathname: '/programme', params: { id: ready.id } });
      return true;
    });
  };
  // The copy takes what is on the page. The recital it came from stays as it was saved.
  const copy = (): void => {
    if (!sound()) return;
    once(() => {
      const made = copyRecital(ready);
      if (!made) return false;
      leave();
      router.dismissTo('/');
      router.push({ pathname: '/recital', params: { id: made } });
      return true;
    });
  };
  const remove = (): void =>
    ask(RECITAL.deleteTitle, RECITAL.deleteBody, DO.delete, () =>
      once(() => {
        if (!old || !removeRecital(old.id)) return false;
        leave();
        router.dismissTo('/');
        return true;
      }),
    );

  return (
    <Page foot={<CueButton label={DO.save} icon="save" onPress={save} />}>
      <Stack.Screen options={{ title: old ? TITLES.recital : TITLES.newRecital }} />
      <Field
        label={RECITAL.name}
        icon="music"
        value={draft.name}
        placeholder={RECITAL.namePlaceholder}
        maxLength={LIMITS.name}
        autoFocus={!old}
        returnKeyType="done"
        trouble={tried && nameless ? RECITAL.nameMissing : null}
        onChangeText={(name) => change({ name })}
      />
      {ran ? null : (
        <Part>
          <WhenField
            mode="date"
            label={RECITAL.date}
            words={dateText(date)}
            value={new Date(momentOf(date, 720))}
            onPick={(d) => change({ date: dayOf(d) })}
          />
          <WhenField
            mode="time"
            label={RECITAL.start}
            words={clock(start, h24)}
            value={new Date(momentOf(date, start))}
            h24={h24}
            onPick={(d) => change({ start: minuteOf(d) })}
          />
          <SwitchLine
            icon="finishFlag"
            label={RECITAL.targetOn}
            on={target !== null}
            onChange={(on) => change({ target: on ? (start + 75) % 1440 : null })}
          />
          {target === null ? null : (
            <WhenField
              mode="time"
              label={RECITAL.target}
              words={clock(target, h24)}
              value={new Date(momentOf(date, target))}
              h24={h24}
              onPick={(d) => change({ target: minuteOf(d) })}
            />
          )}
          {odd ? (
            <Say as="small" shade="late" accessibilityLiveRegion="polite">
              {RECITAL.targetOdd}
            </Say>
          ) : null}
        </Part>
      )}
      <Field
        label={RECITAL.venue}
        icon="location"
        value={draft.venue}
        placeholder={RECITAL.venuePlaceholder}
        maxLength={LIMITS.venue}
        returnKeyType="done"
        onChangeText={(venue) => change({ venue })}
      />
      {old ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <PlainButton label={DO.copy} icon="add" onPress={copy} />
          <PlainButton label={DO.delete} icon="delete" shade="late" onPress={remove} />
        </View>
      ) : null}
    </Page>
  );
}
