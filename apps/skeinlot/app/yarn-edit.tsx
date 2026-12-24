import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { LIMITS } from '../src/domain/check.ts';
import { readMeasure } from '../src/domain/measure.ts';
import { metresFrom, shownLength } from '../src/domain/settings.ts';
import { placesOf, sameMake } from '../src/domain/shelf.ts';
import { removeYarn, saveLot, saveYarn } from '../src/domain/stash.ts';
import { SHADES, type Shade, type Yarn } from '../src/domain/types.ts';
import { change, newId } from '../src/state/act.ts';
import { useKept } from '../src/state/keep.ts';
import { ALERT, DO, SHADE, YARN } from '../src/strings.ts';
import { Band } from '../src/ui/Band.tsx';
import { confirm } from '../src/ui/confirm.ts';
import { Field } from '../src/ui/Field.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { TOUCH, useInk } from '../src/ui/look.ts';
import { dyeLotOf, LotFields, lotIsNamed, type LotDraft } from '../src/ui/LotFields.tsx';
import { Aside, Page } from '../src/ui/Page.tsx';
import { Choice, MainButton, SoftButton } from '../src/ui/press.tsx';
import { woolOf } from '../src/ui/Skeins.tsx';
import { useLeaveGuard } from '../src/ui/useLeaveGuard.ts';
import { useOnce } from '../src/ui/useOnce.ts';
import { Words } from '../src/ui/Words.tsx';

function ShadePicker({
  value,
  onChange,
}: {
  value: Shade | null;
  onChange: (shade: Shade | null) => void;
}) {
  const ink = useInk();
  return (
    <View style={{ gap: 4 }}>
      <Words set="small" tone="soft">
        {`${YARN.shade}: ${value === null ? YARN.noShade : SHADE[value]}`}
      </Words>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}
      >
        {SHADES.map((shade) => {
          const chosen = shade === value;
          return (
            <Pressable
              key={shade}
              accessibilityRole="radio"
              accessibilityLabel={SHADE[shade]}
              accessibilityState={{ checked: chosen }}
              onPress={() => onChange(chosen ? null : shade)}
              style={{
                width: TOUCH,
                height: TOUCH,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: chosen ? 42 : 34,
                  height: chosen ? 42 : 34,
                  borderRadius: 21,
                  borderWidth: chosen ? 3 : 1.5,
                  borderColor: chosen ? ink.madder : ink.ink,
                  backgroundColor: woolOf(shade),
                }}
              />
              {chosen ? (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    end: 0,
                    borderRadius: 9,
                    backgroundColor: ink.band,
                  }}
                >
                  <Icon name="done" size={18} color={ink.madder} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function YarnEditor() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const { stash, settings } = useKept();
  const { unit } = settings;
  // As it was on arrival: saving or deleting must not turn this page into "not here any more" while it slides away.
  const [yarn] = useState(() => stash.yarns.find((y) => y.id === id));
  // A duplicate starts with what the maker's label repeats.
  const [start] = useState(() => {
    const like = stash.yarns.find((y) => y.id === from);
    return yarn ?? (like && sameMake(like));
  });
  const [ids] = useState(() => ({ yarn: newId(), lot: newId() }));
  const once = useOnce();
  const [first] = useState(() => ({
    name: start?.name ?? '',
    colour: start?.colour ?? '',
    shade: start?.shade ?? null,
    length: start?.metresPerSkein == null ? '' : String(shownLength(start.metresPerSkein, unit)),
    grams: start?.gramsPerSkein == null ? '' : String(start.gramsPerSkein),
    place: start?.place ?? '',
    note: start?.note ?? '',
  }));
  const [draft, setDraft] = useState(first);
  const [firstLot] = useState<LotDraft>({ dyeLot: '', lost: false, onHand: 0 });
  const [lot, setLot] = useState(firstLot);
  const leave = useLeaveGuard(
    draft !== first || lot !== firstLot || (!yarn && start !== undefined),
  );
  if (id !== undefined && !yarn) return <Gone />;

  const set = (patch: Partial<typeof first>): void => setDraft({ ...draft, ...patch });
  const length = readMeasure(draft.length);
  const grams = readMeasure(draft.grams);
  const places = placesOf(stash).filter(
    (p) => p.toLowerCase() !== draft.place.trim().toLowerCase(),
  );
  const withLot = lot.onHand !== 0 || lotIsNamed(lot);
  const ready =
    draft.name.trim() !== '' &&
    length !== undefined &&
    grams !== undefined &&
    (!withLot || (lotIsNamed(lot) && lot.onHand !== null));

  const store = (): void => {
    if (!ready) return;
    // An untouched length keeps its exact meters, also when the unit was changed in between.
    const metres =
      start && draft.length === first.length
        ? start.metresPerSkein
        : length === null
          ? null
          : metresFrom(length, unit);
    const next: Yarn = {
      id: yarn?.id ?? ids.yarn,
      createdAt: yarn?.createdAt ?? Date.now(),
      name: draft.name.trim(),
      colour: draft.colour.trim(),
      shade: draft.shade,
      metresPerSkein: metres,
      gramsPerSkein: grams,
      place: draft.place.trim(),
      note: draft.note.trim(),
    };
    const { onHand } = lot;
    const work = (): boolean =>
      change((s) => {
        const withYarn = saveYarn(s, next);
        if (yarn || !withLot || onHand === null) return withYarn;
        return saveLot(withYarn, {
          id: ids.lot,
          yarnId: next.id,
          dyeLot: dyeLotOf(lot),
          onHand,
          createdAt: Date.now(),
        });
      });
    if (!once(work)) return;
    leave();
    if (yarn) router.back();
    else router.replace({ pathname: '/yarn', params: { id: next.id } });
  };
  const drop = (): void => {
    if (!yarn) return;
    const lots = stash.lots.filter((l) => l.yarnId === yarn.id).length;
    confirm(ALERT.deleteYarn(yarn.name, lots), DO.deleteYarn, () => {
      if (!once(() => change((s) => removeYarn(s, yarn.id)))) return;
      leave();
      router.dismissTo('/');
    });
  };
  return (
    <Page foot={<MainButton label={DO.saveYarn} icon="save" onPress={store} disabled={!ready} />}>
      <Stack.Screen
        options={{ title: yarn ? YARN.editTitle : start ? YARN.duplicateTitle : YARN.newTitle }}
      />
      <Band gap={18}>
        <Field
          label={YARN.name}
          placeholder={YARN.nameHint}
          value={draft.name}
          hint={draft.name.trim() === '' ? YARN.nameMissing : null}
          onChangeText={(name) => set({ name })}
          maxLength={LIMITS.name}
          autoFocus={!start}
          autoCapitalize="words"
          returnKeyType="done"
        />
        <Field
          label={YARN.color}
          value={draft.colour}
          onChangeText={(colour) => set({ colour })}
          maxLength={LIMITS.name}
          autoCapitalize="words"
          returnKeyType="done"
        />
        <ShadePicker value={draft.shade} onChange={(shade) => set({ shade })} />
      </Band>
      {yarn ? null : (
        <>
          <Aside>
            <Words set="name" accessibilityRole="header">
              {YARN.firstLot}
            </Words>
          </Aside>
          <Band gap={16}>
            <LotFields
              draft={lot}
              onChange={setLot}
              shade={draft.shade}
              gramsPerSkein={grams ?? null}
              needed={withLot}
            />
          </Band>
        </>
      )}
      <Band gap={18}>
        <Field
          label={YARN.place}
          placeholder={YARN.placeHint}
          value={draft.place}
          onChangeText={(place) => set({ place })}
          maxLength={LIMITS.name}
          returnKeyType="done"
        />
        {places.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {places.slice(0, 6).map((p) => (
              <Choice
                key={p}
                role="button"
                label={p}
                chosen={false}
                onPress={() => set({ place: p })}
              />
            ))}
          </View>
        ) : null}
        <Field
          label={YARN.length(unit)}
          value={draft.length}
          onChangeText={(text) => set({ length: text })}
          problem={length === undefined ? YARN.badMeasure : null}
          keyboardType="decimal-pad"
          maxLength={7}
        />
        <Field
          label={YARN.grams}
          value={draft.grams}
          onChangeText={(text) => set({ grams: text })}
          problem={grams === undefined ? YARN.badMeasure : null}
          keyboardType="decimal-pad"
          maxLength={7}
        />
        <Field
          label={YARN.note}
          value={draft.note}
          onChangeText={(note) => set({ note })}
          maxLength={LIMITS.note}
          multiline
        />
      </Band>
      {yarn ? (
        <Aside>
          <SoftButton tone="short" label={DO.deleteYarn} icon="delete" onPress={drop} />
        </Aside>
      ) : null}
    </Page>
  );
}
