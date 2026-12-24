import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { readMeasure } from '../src/domain/measure.ts';
import { metresFrom } from '../src/domain/settings.ts';
import { findOnShelf, shelfOf, type ShelfYarn } from '../src/domain/shelf.ts';
import { isAmount, removeNeed, saveNeed, tenthsForMetres } from '../src/domain/stash.ts';
import type { Tenths } from '../src/domain/types.ts';
import { change, newId } from '../src/state/act.ts';
import { useKept } from '../src/state/keep.ts';
import { ALERT, DO, NEED, SHELF, YARN } from '../src/strings.ts';
import { Band } from '../src/ui/Band.tsx';
import { Blank } from '../src/ui/Blank.tsx';
import { confirm } from '../src/ui/confirm.ts';
import { Field } from '../src/ui/Field.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { useEdges, useInk } from '../src/ui/look.ts';
import { Aside, Page } from '../src/ui/Page.tsx';
import { MainButton, SoftButton, Toggle } from '../src/ui/press.tsx';
import { SkeinPicker } from '../src/ui/SkeinPicker.tsx';
import { Dab } from '../src/ui/Skeins.tsx';
import { useLeaveGuard } from '../src/ui/useLeaveGuard.ts';
import { useOnce } from '../src/ui/useOnce.ts';
import { Words } from '../src/ui/Words.tsx';

function ChooseYarn({ onChoose }: { onChoose: (id: string) => void }) {
  const ink = useInk();
  const edges = useEdges();
  const { stash } = useKept();
  const [typed, setTyped] = useState('');
  const shelf = useMemo(() => shelfOf(stash), [stash]);
  const rows = useMemo(() => findOnShelf(shelf, null, typed), [shelf, typed]);
  const row = ({ yarn, free }: ShelfYarn) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[yarn.name, yarn.colour, NEED.free(free)]
        .filter((t) => t.trim() !== '')
        .join(', ')}
      onPress={() => onChoose(yarn.id)}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
    >
      <Band>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Dab shade={yarn.shade} />
          <View style={{ flex: 1 }}>
            <Words set="name">{yarn.name}</Words>
            {yarn.colour.trim() ? <Words set="color">{yarn.colour}</Words> : null}
          </View>
          <Words set="small" tone="soft">
            {NEED.free(free)}
          </Words>
        </View>
      </Band>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, backgroundColor: ink.felt }}>
      <FlashList
        data={rows}
        keyExtractor={(r) => r.yarn.id}
        renderItem={({ item }) => row(item)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={[edges, { paddingVertical: 12, gap: 12 }]}>
            <Words set="title" accessibilityRole="header">
              {NEED.which}
            </Words>
            {shelf.length > 8 ? (
              <Field
                label={SHELF.searchHint}
                value={typed}
                onChangeText={setTyped}
                autoCorrect={false}
                maxLength={60}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={<Blank words={SHELF.noMatch} />}
      />
    </View>
  );
}

export default function NeedEditor() {
  const { projectId, id } = useLocalSearchParams<{ projectId: string; id?: string }>();
  const { stash, settings } = useKept();
  // As it was on arrival: saving or deleting must not turn this page into "not here any more" while it slides away.
  const [need] = useState(() => stash.needs.find((n) => n.id === id));
  const [chosen, setChosen] = useState<string | null>(need?.yarnId ?? null);
  const [amount, setAmount] = useState<Tenths | null>(need?.amount ?? 0);
  const [oneLot, setOneLot] = useState(need?.oneLot ?? true);
  const [length, setLength] = useState('');
  const [freshId] = useState(newId);
  const once = useOnce();
  const leave = useLeaveGuard(
    need ? amount !== need.amount || oneLot !== need.oneLot : chosen !== null && amount !== 0,
  );
  const project = stash.projects.find((p) => p.id === projectId);
  if (!project || (id !== undefined && !need)) return <Gone />;
  // A yarn is needed once in a project. Choosing it again leads to the amount that is already there.
  const pick = (yarnId: string): void => {
    const known = stash.needs.find((n) => n.projectId === project.id && n.yarnId === yarnId);
    if (known) router.replace({ pathname: '/need-edit', params: { projectId, id: known.id } });
    else setChosen(yarnId);
  };
  if (chosen === null) return <ChooseYarn onChoose={pick} />;
  const yarn = stash.yarns.find((y) => y.id === chosen);
  if (!yarn) return <Gone />;

  const typeLength = (text: string): void => {
    setLength(text);
    const read = readMeasure(text);
    if (typeof read === 'number')
      setAmount(tenthsForMetres(metresFrom(read, settings.unit), yarn.metresPerSkein));
  };
  const store = (): void => {
    if (!isAmount(amount)) return;
    const base = need ?? {
      id: freshId,
      projectId: project.id,
      yarnId: yarn.id,
      used: 0,
      lotUsedId: null,
    };
    if (
      !once(() =>
        change((s) => saveNeed(s, { ...base, amount, oneLot }), { projectId: project.id }),
      )
    )
      return;
    leave();
    router.back();
  };
  const drop = (): void => {
    if (!need) return;
    confirm(ALERT.removeNeed(yarn.name), DO.removeNeed, () => {
      if (!once(() => change((s) => removeNeed(s, need.id), { projectId: project.id }))) return;
      leave();
      router.back();
    });
  };
  return (
    <Page
      foot={
        <MainButton
          label={DO.saveNeed}
          icon="save"
          onPress={store}
          disabled={amount === null || amount === 0 || readMeasure(length) === undefined}
        />
      }
    >
      <Stack.Screen options={{ title: need ? NEED.editTitle : NEED.newTitle }} />
      <Aside>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Dab shade={yarn.shade} />
          <View style={{ flex: 1 }}>
            <Words set="name">{yarn.name}</Words>
            {yarn.colour.trim() ? <Words set="color">{yarn.colour}</Words> : null}
          </View>
        </View>
      </Aside>
      <Band gap={18}>
        <SkeinPicker
          label={NEED.amount}
          value={amount}
          onChange={(next) => {
            setLength('');
            setAmount(next);
          }}
          shade={yarn.shade}
        />
        {amount === 0 ? (
          <Words set="small" tone="soft">
            {NEED.amountMissing}
          </Words>
        ) : null}
        {yarn.metresPerSkein === null ? null : (
          <Field
            label={NEED.length(settings.unit)}
            value={length}
            onChangeText={typeLength}
            problem={readMeasure(length) === undefined ? YARN.badMeasure : null}
            keyboardType="decimal-pad"
            maxLength={7}
          />
        )}
        <Toggle
          icon="tag"
          label={NEED.oneLot}
          note={NEED.oneLotNote}
          on={oneLot}
          onChange={setOneLot}
        />
      </Band>
      {need ? (
        <Aside>
          <SoftButton tone="short" label={DO.removeNeed} icon="delete" onPress={drop} />
        </Aside>
      ) : null}
    </Page>
  );
}
