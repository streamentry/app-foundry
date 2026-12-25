import { useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { MOST_MARK, PLACES, readSum, sumText, type Places } from '../src/core/coin.ts';
import { amend, create, LENGTHS, type Draft, type Hire } from '../src/core/hire.ts';
import { usedBefore } from '../src/core/pairs.ts';
import { nextAfternoon } from '../src/core/time.ts';
import { sameName, USUAL_VIEWS, VIEW_ICONS, type ViewSeed } from '../src/core/views.ts';
import { SUM_WORDS } from '../src/core/words.ts';
import { ChipRow, LineButton, MainButton, PickChip } from '../src/pieces/Buttons.tsx';
import { Field, MomentField } from '../src/pieces/Field.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { useLatch, useUnsaved } from '../src/pieces/leave.ts';
import { Column, Page, Part } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { add, changeSettings, newId, work } from '../src/shelf/act.ts';
import { look, useShelf } from '../src/shelf/store.ts';

export default function EditPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { hires } = useShelf();
  const hire = id === undefined ? null : hires.find((h) => h.id === id);
  return hire === undefined ? <Gone /> : <Edit hire={hire} />;
}

type Typed = Omit<Draft, 'deposit'> & {
  readonly sum: string;
  readonly mark: string;
  readonly places: Places;
};
function typedFrom(hire: Hire | null): Typed {
  const { coin } = look().settings;
  const { mark, places } = hire?.deposit ?? coin;
  return {
    thing: hire?.thing ?? '',
    firm: hire?.firm ?? '',
    agreement: hire?.agreement ?? '',
    note: hire?.note ?? '',
    outAt: hire?.outAt ?? Date.now(),
    dueAt: hire?.dueAt ?? null,
    sum: hire?.deposit ? sumText(hire.deposit) : '',
    mark,
    places,
  };
}
const PLACE_WORDS: Readonly<Record<Places, string>> = { 0: '0', 2: '0.00', 3: '0.000' };

function Edit({ hire }: { hire: Hire | null }) {
  const track = useTrack();
  const { hires } = useShelf();
  const [first] = useState(() => typedFrom(hire));
  const [typed, setTyped] = useState(first);
  const [views, setViews] = useState<readonly ViewSeed[]>(USUAL_VIEWS);
  const [more, setMore] = useState(hire !== null);
  const [wrong, setWrong] = useState<string | null>(null);
  const set = (patch: Partial<Typed>): void => {
    setWrong(null);
    setTyped((now) => ({ ...now, ...patch }));
  };
  const unsaved = JSON.stringify(typed) !== JSON.stringify(first) || views !== USUAL_VIEWS;
  const release = useUnsaved(unsaved);
  const once = useLatch();

  const save = (): void => {
    const mark = typed.mark.trim();
    const read = readSum(typed.sum, typed.places);
    if (!read.ok && read.why !== 'empty') return setWrong(SUM_WORDS[read.why]);
    if (read.ok && mark === '') return setWrong('Enter the currency, for example $.');
    const deposit = read.ok ? { minor: read.minor, mark, places: typed.places } : null;
    const { thing, firm, agreement, note, outAt, dueAt } = typed;
    const draft: Draft = { thing, firm, agreement, note, outAt, dueAt, deposit };
    const id = hire?.id ?? newId();
    const seeds = views.map((v) => ({ ...v, id: newId() }));
    const store = (): boolean =>
      hire === null ? add(create(draft, seeds, id)) : work(id, (h) => amend(h, draft));
    if (!once(store)) return;
    const { coin } = look().settings;
    if (deposit && (deposit.mark !== coin.mark || deposit.places !== coin.places))
      changeSettings({ coin: { mark: deposit.mark, places: deposit.places } });
    release();
    if (hire !== null) return router.back();
    track('feature_used', { feature: 'hire_started' });
    router.replace({ pathname: '/walk', params: { id, side: 'out' } });
  };

  const suggest = (field: 'thing' | 'firm') => {
    const names = usedBefore(hires, field).filter((n) => !sameName(n, typed[field]));
    return names.length === 0 || hire !== null ? null : (
      <ChipRow label="Used before">
        {names.map((name) => (
          <PickChip
            key={name}
            label={name}
            picked={false}
            role="button"
            icon="history"
            onPress={() => set({ [field]: name })}
          />
        ))}
      </ChipRow>
    );
  };

  return (
    <Page
      foot={
        <MainButton
          label={hire === null ? 'Start pictures' : 'Save'}
          icon={hire === null ? 'camera' : 'save'}
          onPress={save}
        />
      }
    >
      <Stack.Screen options={{ title: hire === null ? 'New hire' : 'Edit hire' }} />
      <Column gap={16}>
        <Field
          label="What you are hiring"
          icon="truck"
          placeholder="Mini excavator"
          value={typed.thing}
          maxLength={LENGTHS.thing}
          autoCapitalize="sentences"
          onChange={(thing) => set({ thing })}
        />
        {suggest('thing')}
        <Field
          label="Who from"
          icon="business"
          placeholder="Name of the hire firm"
          value={typed.firm}
          maxLength={LENGTHS.firm}
          autoCapitalize="words"
          onChange={(firm) => set({ firm })}
        />
        {suggest('firm')}
        <MomentField
          label="Due back"
          value={typed.dueAt}
          usual={nextAfternoon(typed.outAt)}
          clearable
          onChange={(dueAt) => set({ dueAt })}
        />
      </Column>
      {hire === null ? <ViewList views={views} onChange={setViews} /> : null}
      {more ? (
        <Part title="Paperwork">
          <Field
            label="Deposit"
            icon="money"
            placeholder="None"
            value={typed.sum}
            keyboardType="decimal-pad"
            maxLength={20}
            onChange={(sum) => set({ sum })}
          />
          {typed.sum.trim() === '' ? null : (
            <View style={{ gap: 12 }}>
              <Field
                label="Currency"
                icon="coins"
                value={typed.mark}
                maxLength={MOST_MARK}
                autoCorrect={false}
                onChange={(mark) => set({ mark })}
              />
              <ChipRow label="Digits after the point">
                {PLACES.map((places) => (
                  <PickChip
                    key={places}
                    label={PLACE_WORDS[places]}
                    picked={typed.places === places}
                    onPress={() => set({ places })}
                  />
                ))}
              </ChipRow>
            </View>
          )}
          <Field
            label="Agreement number"
            icon="number"
            value={typed.agreement}
            maxLength={LENGTHS.agreement}
            autoCorrect={false}
            onChange={(agreement) => set({ agreement })}
          />
          <MomentField
            label="Picked up"
            value={typed.outAt}
            usual={typed.outAt}
            onChange={(outAt) => set({ outAt: outAt ?? typed.outAt })}
          />
          <Field
            label="Note"
            icon="note"
            multiline
            value={typed.note}
            maxLength={LENGTHS.note}
            onChange={(note) => set({ note })}
          />
        </Part>
      ) : (
        <Column>
          <LineButton
            label="Add paperwork"
            icon="receipt"
            spoken="Add deposit, agreement number, pick-up time and a note"
            onPress={() => setMore(true)}
          />
        </Column>
      )}
      {wrong === null ? null : (
        <Column>
          <Say tone="alert" accessibilityRole="alert">
            {wrong}
          </Say>
        </Column>
      )}
    </Page>
  );
}

/** The lap in its order. A touch takes a view out or puts it back in its place. */
function ViewList({
  views,
  onChange,
}: {
  views: readonly ViewSeed[];
  onChange: (views: readonly ViewSeed[]) => void;
}) {
  const has = (seed: ViewSeed): boolean => views.includes(seed);
  return (
    <Part
      title="Walk-round"
      note={`${views.length} views, in this order. More can be added on the way.`}
    >
      <ChipRow>
        {USUAL_VIEWS.map((seed) => (
          <PickChip
            key={seed.name}
            label={seed.name}
            icon={VIEW_ICONS[seed.kind]}
            role="checkbox"
            picked={has(seed)}
            onPress={() => onChange(USUAL_VIEWS.filter((v) => (v === seed ? !has(seed) : has(v))))}
          />
        ))}
      </ChipRow>
    </Part>
  );
}
