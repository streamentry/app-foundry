import { useEffect, useState } from 'react';
import { Alert, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { Stack, router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { MAX_PLANS, roomFor } from '../src/core/backup.ts';
import { MAX_PER } from '../src/core/block.ts';
import { layOut } from '../src/core/layout.ts';
import {
  MEASURES,
  areaText,
  sizeText,
  spokenSize,
  stepBy,
  type System,
} from '../src/core/measure.ts';
import {
  MAX_BLOCKS,
  MAX_NAME,
  QUILT_SIZES,
  SPARES,
  TEMPLATES,
  applyTemplate,
  freeName,
  newPlan,
  problemOf,
  setPer,
  switchSystem,
  type Edge,
  type Plan,
} from '../src/core/plan.ts';
import { keepTrueTicks, prepareSave } from '../src/core/progress.ts';
import { textLimit } from '../src/core/scale.ts';
import { counted, overText } from '../src/core/words.ts';
import { notSaved, succeeded } from '../src/feedback.ts';
import { refreshNudges } from '../src/services/nudges.ts';
import { getSnapshot, newId, planById, savePlan, systemOf } from '../src/store.ts';
import { BlockEditor } from '../src/ui/BlockEditor.tsx';
import { FabricEditor } from '../src/ui/FabricEditor.tsx';
import {
  ActionButton,
  Heading,
  Note,
  Options,
  Panel,
  Stepper,
  SwitchRow,
  Txt,
} from '../src/ui/kit.tsx';
import { QuiltMat } from '../src/ui/Quilt.tsx';
import { FabricPicker } from '../src/ui/Swatch.tsx';
import { usePalette, useSides } from '../src/ui/theme.ts';

/** Where the editor goes once the guard against losing changes is off. `asked` repeats what the quilter did. */
type Leaving =
  | { readonly to: 'nowhere' | 'asked' | 'back' | 'list' }
  | { readonly to: 'new' | 'copy'; readonly id: string };

type Change = (edit: (p: Plan) => Plan) => void;
interface Part {
  readonly plan: Plan;
  readonly change: Change;
}

const startPlan = (): Plan => {
  const { plans, settings } = getSnapshot();
  return newPlan(systemOf(settings), newId(), freeName(plans), Date.now());
};

export default function Editor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const p = usePalette();
  const sides = useSides();
  const inset = useSafeAreaInsets();
  const window = useWindowDimensions();
  const track = useTrack();
  const [saved] = useState(() => planById(id));
  const [first] = useState(() => saved ?? startPlan());
  const [draft, setDraft] = useState(first);
  const [leaving, setLeaving] = useState<Leaving>({ to: 'nowhere' });
  const change: Change = (edit) => setDraft(edit);
  const problem = problemOf(draft);

  usePreventRemove(draft !== first && leaving.to === 'nowhere', ({ repeat }) => {
    Alert.alert('Discard your changes?', undefined, [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setLeaving({ to: 'asked' });
          repeat();
        },
      },
    ]);
  });
  // Leaves only after the guard above has been switched off.
  useEffect(() => {
    if (leaving.to === 'back') router.back();
    if (leaving.to === 'list') router.dismissTo('/');
    if (leaving.to === 'new')
      router.replace({ pathname: '/plan/[id]', params: { id: leaving.id } });
    if (leaving.to === 'copy') {
      // The screens below still belong to the plan that was deleted.
      router.dismissTo('/');
      router.push({ pathname: '/plan/[id]', params: { id: leaving.id } });
    }
  }, [leaving]);

  const write = (plan: Plan, next: Leaving): void => {
    const adds = !planById(plan.id);
    if (adds && roomFor(getSnapshot().plans.length) === 0) {
      Alert.alert(
        'No room for another plan',
        `Patchyard holds ${MAX_PLANS} plans. Delete one first.`,
      );
      return;
    }
    if (!savePlan({ ...plan, updatedAt: Date.now() })) {
      notSaved();
      return;
    }
    succeeded();
    track('feature_used', { feature: 'plan_saved' });
    refreshNudges();
    setLeaving(next);
  };
  const saveAsNew = (): void => {
    const now = Date.now();
    const copy = { ...keepTrueTicks(draft).plan, id: newId(), createdAt: now };
    write(copy, { to: 'copy', id: copy.id });
  };
  const offerNew = (): void =>
    Alert.alert('This plan was deleted', 'Save your changes as a new plan, or drop them?', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => setLeaving({ to: 'list' }) },
      { text: 'Save as new', onPress: saveAsNew },
    ]);
  /** `agreed` is the warning the quilter said yes to. If the saved plan changed meanwhile, the new one is shown. */
  const save = (agreed: string | null): void => {
    if (!saved) {
      write(draft, { to: 'new', id: draft.id });
      return;
    }
    const check = prepareSave(first, draft, planById(saved.id));
    if (check.kind === 'deleted') {
      offerNew();
      return;
    }
    const warning = [
      check.newer
        ? 'This plan was changed elsewhere since you opened it. Saving replaces that.'
        : '',
      check.lost > 0
        ? `${counted(check.lost, 'cut')} no longer ${check.lost === 1 ? 'matches' : 'match'} and will be unticked.`
        : '',
    ]
      .filter(Boolean)
      .join(' ');
    if (warning === '' || warning === agreed) {
      write(check.plan, { to: 'back' });
      return;
    }
    Alert.alert('Save anyway?', warning, [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Save', onPress: () => save(warning) },
    ]);
  };

  const width = window.width - 2 * sides.paddingStart;
  const mat = <QuiltMat plan={draft} width={width} height={200} />;
  // On a phone held sideways a fixed drawing would leave no room for the controls.
  const pinned = window.height >= 560;
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: saved ? 'Edit plan' : 'New plan' }} />
      {pinned ? <View style={{ ...sides, paddingBottom: 10 }}>{mat}</View> : null}
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...sides, paddingBottom: 24, gap: 14 }}
      >
        {pinned ? null : mat}
        <Panel>
          <TextInput
            defaultValue={first.name}
            onChangeText={(t) => change((x) => ({ ...x, name: t.trim() || first.name }))}
            maxLength={MAX_NAME}
            maxFontSizeMultiplier={textLimit(20)}
            accessibilityLabel="Plan name"
            returnKeyType="done"
            autoCorrect={false}
            style={{
              minHeight: 48,
              color: p.ink,
              fontSize: 20,
              fontWeight: '600',
              borderBottomWidth: 1,
              borderColor: p.edge,
            }}
          />
          {saved ? null : (
            <Options<System>
              name="Units"
              value={draft.system}
              options={[
                { value: 'in', label: 'Inches' },
                { value: 'cm', label: 'Centimeters' },
              ]}
              onChange={(s) => change((x) => switchSystem(x, s))}
            />
          )}
        </Panel>
        <SizePart plan={draft} change={change} />
        <BlockPart plan={draft} change={change} width={width} />
        <Panel>
          <Heading>Fabrics</Heading>
          <FabricEditor plan={draft} change={change} />
        </Panel>
        <EdgesPart plan={draft} change={change} />
        <CuttingPart plan={draft} change={change} />
      </ScrollView>
      <View
        style={{
          ...sides,
          paddingTop: 10,
          paddingBottom: Math.max(inset.bottom, 12),
          gap: 8,
          backgroundColor: p.panel,
          borderTopWidth: 1,
          borderColor: p.rule,
        }}
      >
        <Summary plan={draft} />
        <ActionButton
          main
          icon="save"
          label="Save plan"
          disabled={problem !== null}
          onPress={() => save(null)}
        />
      </View>
    </View>
  );
}

/** The result while editing, or what stands in its way. */
function Summary({ plan }: { plan: Plan }) {
  const problem = problemOf(plan);
  if (problem?.kind === 'uneven')
    return (
      <Note
        icon="warning"
        tone="alert"
      >{`${sizeText(plan.block.size, plan.system)} does not split evenly for this block`}</Note>
    );
  if (problem)
    return (
      <Note
        icon="warning"
        tone="alert"
      >{`More than ${MAX_BLOCKS} blocks one way. Use a larger block`}</Note>
    );
  const g = layOut(plan.size, plan.block.size, plan.sash.width, plan.border.width);
  return (
    <Note icon="ruler">{`${g.across} × ${g.down} blocks, ${areaText(g.width, g.height, plan.system)}`}</Note>
  );
}

/** A stepper for a length in the plan's own units. */
function Length({
  icon,
  label,
  value,
  range,
  system,
  zero,
  onChange,
}: {
  icon: IconName;
  label: string;
  value: number;
  range: { min: number; max: number; step: number };
  system: System;
  zero?: string;
  onChange: (step: (n: number) => number) => void;
}) {
  return (
    <Stepper
      icon={icon}
      label={label}
      value={value === 0 && zero ? zero : sizeText(value, system)}
      spoken={value === 0 && zero ? zero : spokenSize(value, system)}
      atMin={value <= range.min}
      atMax={value >= range.max}
      onStep={(d) => onChange((n) => stepBy(n, d, range))}
    />
  );
}

const BY_BLOCKS = 'blocks';

function SizePart({ plan, change }: Part) {
  const { size, system } = plan;
  const presets = QUILT_SIZES[system];
  const range = MEASURES[system].quilt;
  const grid = layOut(size, plan.block.size, plan.sash.width, plan.border.width);
  const preset =
    size.kind === 'grid'
      ? BY_BLOCKS
      : (presets.find((s) => s.width === size.width && s.height === size.height)?.name ?? null);
  const pick = (name: string): void =>
    change((x) => {
      const found = presets.find((s) => s.name === name);
      if (found)
        return { ...x, size: { kind: 'target', width: found.width, height: found.height } };
      return {
        ...x,
        size: {
          kind: 'grid',
          across: Math.min(MAX_BLOCKS, grid.across),
          down: Math.min(MAX_BLOCKS, grid.down),
        },
      };
    });
  const over = overText(grid.overWidth, grid.overHeight, system);
  const count = { min: 1, max: MAX_BLOCKS, step: 1 };
  return (
    <Panel>
      <Heading>Quilt size</Heading>
      <Options
        name="Quilt size"
        value={preset}
        onChange={pick}
        options={[
          ...presets.map((s) => ({
            value: s.name,
            label: s.name,
            spoken: `${s.name}, ${areaText(s.width, s.height, system)}`,
          })),
          { value: BY_BLOCKS, label: 'By blocks' },
        ]}
      />
      {size.kind === 'target' ? (
        <>
          <Length
            icon="ruler"
            label="Width"
            value={size.width}
            range={range}
            system={system}
            onChange={(step) =>
              change((x) =>
                x.size.kind === 'target'
                  ? { ...x, size: { ...x.size, width: step(x.size.width) } }
                  : x,
              )
            }
          />
          <Length
            icon="ruler"
            label="Length"
            value={size.height}
            range={range}
            system={system}
            onChange={(step) =>
              change((x) =>
                x.size.kind === 'target'
                  ? { ...x, size: { ...x.size, height: step(x.size.height) } }
                  : x,
              )
            }
          />
          {over && problemOf(plan) === null ? <Note icon="info">{over}</Note> : null}
        </>
      ) : (
        <>
          <Stepper
            icon="puzzle"
            label="Blocks across"
            value={String(size.across)}
            atMin={size.across <= 1}
            atMax={size.across >= MAX_BLOCKS}
            onStep={(d) =>
              change((x) =>
                x.size.kind === 'grid'
                  ? { ...x, size: { ...x.size, across: stepBy(x.size.across, d, count) } }
                  : x,
              )
            }
          />
          <Stepper
            icon="puzzle"
            label="Blocks down"
            value={String(size.down)}
            atMin={size.down <= 1}
            atMax={size.down >= MAX_BLOCKS}
            onStep={(d) =>
              change((x) =>
                x.size.kind === 'grid'
                  ? { ...x, size: { ...x.size, down: stepBy(x.size.down, d, count) } }
                  : x,
              )
            }
          />
        </>
      )}
    </Panel>
  );
}

const sameBlock = (plan: Plan, id: string): boolean => {
  const t = applyTemplate(plan, id);
  return (
    t.fabrics.length === plan.fabrics.length &&
    JSON.stringify(t.block.cells) === JSON.stringify(plan.block.cells)
  );
};

function BlockPart({ plan, change, width }: Part & { width: number }) {
  const { block, system } = plan;
  const problem = problemOf(plan);
  const chosen = TEMPLATES.find((t) => sameBlock(plan, t.id))?.id ?? null;
  return (
    <Panel>
      <Heading>Block</Heading>
      <Options
        name="Start from"
        value={chosen}
        options={TEMPLATES.map((t) => ({ value: t.id, label: t.name }))}
        onChange={(id) => change((x) => applyTemplate(x, id))}
      />
      <Length
        icon="ruler"
        label="Block size"
        value={block.size}
        range={MEASURES[system].block}
        system={system}
        onChange={(step) =>
          change((x) => ({ ...x, block: { ...x.block, size: step(x.block.size) } }))
        }
      />
      {problem?.kind === 'uneven' ? (
        <View style={{ gap: 8 }}>
          <Note icon="warning" tone="alert">
            Pieces would be finer than a ruler shows. These sizes work:
          </Note>
          <Options
            name="Sizes that work"
            value={null}
            options={problem.sizes.map((s) => ({
              value: s,
              label: sizeText(s, system),
              spoken: spokenSize(s, system),
            }))}
            onChange={(size) => change((x) => ({ ...x, block: { ...x.block, size } }))}
          />
        </View>
      ) : null}
      <BlockEditor key={block.per} plan={plan} change={change} side={Math.min(264, width - 40)} />
      <Options
        name="Cells per side"
        value={block.per}
        options={Array.from({ length: MAX_PER }, (_, i) => ({
          value: i + 1,
          label: `${i + 1} × ${i + 1}`,
          spoken: `${i + 1} by ${i + 1} cells`,
        }))}
        onChange={(per) => change((x) => setPer(x, per))}
      />
    </Panel>
  );
}

function EdgesPart({ plan, change }: Part) {
  const { system } = plan;
  const m = MEASURES[system];
  const range = { min: 0, ...m.edge };
  const edge = (key: 'sash' | 'border' | 'binding', next: (e: Edge) => Edge): void =>
    change((x) => ({ ...x, [key]: next(x[key]) }));
  const cloth = (key: 'sash' | 'border' | 'binding', name: string) =>
    plan[key].width > 0 ? (
      <FabricPicker
        name={name}
        fabrics={plan.fabrics}
        value={plan[key].fabric}
        onChange={(fabric) => edge(key, (e) => ({ ...e, fabric }))}
      />
    ) : null;
  return (
    <Panel>
      <Heading>Edges</Heading>
      <Length
        icon="area"
        label="Sashing"
        value={plan.sash.width}
        zero="None"
        range={range}
        system={system}
        onChange={(step) => edge('sash', (e) => ({ ...e, width: step(e.width) }))}
      />
      {cloth('sash', 'Sashing fabric')}
      <Length
        icon="area"
        label="Border"
        value={plan.border.width}
        zero="None"
        range={range}
        system={system}
        onChange={(step) => edge('border', (e) => ({ ...e, width: step(e.width) }))}
      />
      {cloth('border', 'Border fabric')}
      <Txt>Binding strips</Txt>
      <Options
        name="Binding strips"
        value={plan.binding.width}
        options={[
          ...m.binding.map((w) => ({
            value: w,
            label: sizeText(w, system),
            spoken: spokenSize(w, system),
          })),
          { value: 0, label: 'None' },
        ]}
        onChange={(width) => edge('binding', (e) => ({ ...e, width }))}
      />
      {cloth('binding', 'Binding fabric')}
    </Panel>
  );
}

function CuttingPart({ plan, change }: Part) {
  const { system } = plan;
  const m = MEASURES[system];
  const size = (value: number, shown = value) => ({
    value,
    label: sizeText(shown, system),
    spoken: spokenSize(shown, system),
  });
  return (
    <Panel>
      <Heading>Cutting</Heading>
      <Txt>Seam</Txt>
      <Options
        name="Seam"
        value={plan.seamPair}
        options={m.seamPairs.map((s) => size(s, s / 2))}
        onChange={(seamPair) => change((x) => ({ ...x, seamPair }))}
      />
      <Txt>Usable fabric width</Txt>
      <Options
        name="Usable fabric width"
        value={plan.usable}
        options={m.usable.map((u) => size(u))}
        onChange={(usable) => change((x) => ({ ...x, usable }))}
      />
      <Txt>Spare cloth</Txt>
      <Options
        name="Spare cloth"
        value={plan.spare}
        options={SPARES.map((s) => ({ value: s, label: s === 0 ? 'None' : `${s}%` }))}
        onChange={(spare) => change((x) => ({ ...x, spare }))}
      />
      <SwitchRow
        icon="cut"
        label="Cut triangles large, then trim"
        value={plan.oversize}
        onChange={(oversize) => change((x) => ({ ...x, oversize }))}
      />
    </Panel>
  );
}
