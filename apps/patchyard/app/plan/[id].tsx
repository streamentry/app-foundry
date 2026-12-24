import { useMemo, useRef } from 'react';
import { Alert, Linking, ScrollView, View, useWindowDimensions } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { workOut, type CutPlan } from '../../src/core/cutlist.ts';
import { areaText, fabricText, sizeText, spokenFabric } from '../../src/core/measure.ts';
import type { Plan } from '../../src/core/plan.ts';
import { lastCut, nextCut, tallyOf, toggleCut } from '../../src/core/progress.ts';
import { counted, cutTitle, overText, setDetail, setTitle } from '../../src/core/words.ts';
import { notSaved, say, succeeded, tapped } from '../../src/feedback.ts';
import { review } from '../../src/review.ts';
import { sharePlan } from '../../src/services/files.ts';
import { allowNudges, refreshNudges } from '../../src/services/nudges.ts';
import { deletePlan, planById, savePlan, saveSettings, useStore } from '../../src/store.ts';
import { CutRow } from '../../src/ui/CutRow.tsx';
import { ActionButton, Blank, Heading, IconButton, Note, Panel, Txt } from '../../src/ui/kit.tsx';
import { clothOf, QuiltMat } from '../../src/ui/Quilt.tsx';
import { Swatch } from '../../src/ui/Swatch.tsx';
import { usePalette, useSides, useStacked } from '../../src/ui/theme.ts';

/** A second tap this soon after a cut is a slip, not the next cut. */
const DOUBLE_TAP = 700;

export default function PlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { plans } = useStore();
  const p = usePalette();
  const plan = plans.find((x) => x.id === id);
  if (!plan) {
    return (
      <Blank art={<Icon name="empty" size={56} color={p.soft} />} title="This plan is gone">
        <ActionButton main icon="list" label="All plans" onPress={() => router.dismissTo('/')} />
      </Blank>
    );
  }
  return <PlanView plan={plan} />;
}

function PlanView({ plan }: { plan: Plan }) {
  const inset = useSafeAreaInsets();
  const sides = useSides();
  const window = useWindowDimensions();
  const track = useTrack();
  const { settings, settingsReadable } = useStore();
  const lastTap = useRef(0);
  const result = useMemo(() => workOut(plan), [plan]);
  const cloth = useMemo(() => clothOf(plan.fabrics), [plan.fabrics]);
  const next = nextCut(result, plan.cut);
  const { grid, backing } = result;
  const { system } = plan;
  const over = overText(grid.overWidth, grid.overHeight, system);

  const toggle = (key: string): void => {
    const now = Date.now();
    // Read again, because two taps can arrive before the screen is drawn. A deleted plan is not brought back.
    const current = planById(plan.id);
    if (!current) return;
    const { plan: changed, finishedFabric } = toggleCut(current, key, now);
    if (!savePlan(changed)) {
      notSaved();
      return;
    }
    if (finishedFabric) {
      succeeded();
      review.completed();
    } else tapped();
    const after = nextCut(result, changed.cut);
    say(
      after ? `Next: ${cutTitle(after.line, system)}, ${after.fabric.name}` : 'Everything is cut',
    );
    refreshNudges();
  };
  const cutNext = (key: string): void => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP) return;
    lastTap.current = now;
    toggle(key);
  };
  const share = (): void => {
    sharePlan(plan)
      .then((sent) => {
        if (sent) track('feature_used', { feature: 'list_shared' });
      })
      .catch(() => Alert.alert('That did not work', 'The list could not be shared.'));
  };
  const remove = (): void =>
    Alert.alert(`Delete ${plan.name}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (!deletePlan(plan.id)) {
            notSaved();
            return;
          }
          refreshNudges();
          router.back();
        },
      },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          title: plan.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon="edit"
                label="Edit plan"
                onPress={() => router.push({ pathname: '/edit', params: { id: plan.id } })}
              />
              <IconButton icon="share" label="Share list" onPress={share} />
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ ...sides, paddingTop: 4, paddingBottom: 24, gap: 18 }}>
        <QuiltMat
          plan={plan}
          width={window.width - 2 * sides.paddingStart}
          height={Math.min(300, Math.max(200, window.height * 0.36))}
        />
        <View style={{ gap: 4 }}>
          <Txt size={28} figure>
            {areaText(grid.width, grid.height, system)}
          </Txt>
          <Txt tone="soft">{`${grid.across} × ${grid.down} blocks of ${sizeText(plan.block.size, system)}`}</Txt>
          {over ? <Note icon="ruler">{over}</Note> : null}
        </View>
        <Shopping plan={plan} result={result} />
        {!settingsReadable || settings.nudgeAsked || tallyOf(plan, result).cut === 0 ? null : (
          <ReminderOffer />
        )}
        {result.fabrics.map((f) => (
          <Panel key={f.fabric.id} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4 }}>
              <Swatch fabric={f.fabric} />
              <View style={{ flex: 1 }}>
                <Heading>{f.fabric.name}</Heading>
                <Txt size={15} tone="soft">
                  {counted(
                    f.lines.reduce((n, l) => n + l.strips, 0),
                    'strip',
                  )}
                </Txt>
              </View>
            </View>
            {f.lines.map((l) => (
              <CutRow
                key={l.key}
                line={l}
                fabric={f.fabric.name}
                system={system}
                usable={plan.usable}
                color={cloth[f.fabric.id]!}
                cut={plan.cut.includes(l.key)}
                next={next?.line.key === l.key}
                onToggle={() => toggle(l.key)}
              />
            ))}
          </Panel>
        ))}
        {result.sets.length > 0 ? <StripSets plan={plan} result={result} /> : null}
        <Panel style={{ gap: 4 }}>
          <Heading>Backing</Heading>
          <Txt>{`${counted(backing.panels, 'panel')}, ${sizeText(backing.panelLength, system)} long`}</Txt>
          <Txt
            size={15}
            tone="soft"
          >{`Sewn together at least ${areaText(backing.width, backing.height, system)}`}</Txt>
        </Panel>
        <Note icon="info">Cut and sew one test block first.</Note>
        <ActionButton
          icon="delete"
          danger
          label="Delete plan"
          onPress={remove}
          style={{ alignSelf: 'center' }}
        />
      </ScrollView>
      <NextBar
        plan={plan}
        result={result}
        bottom={inset.bottom}
        onCut={cutNext}
        onUndo={toggle}
        onShare={share}
      />
    </View>
  );
}

/** What to buy, before anything is cut. */
function Shopping({ plan, result }: { plan: Plan; result: CutPlan }) {
  const p = usePalette();
  const stacked = useStacked();
  const { system } = plan;
  const rows = [
    ...result.fabrics.map((f) => ({
      key: f.fabric.id,
      name: f.fabric.name,
      buy: f.buy,
      art: <Swatch fabric={f.fabric} size={30} />,
    })),
    {
      key: 'backing',
      name: 'Backing',
      buy: result.backing.buy,
      art: (
        <View style={{ width: 30, alignItems: 'center' }}>
          <Icon name="card" size={22} color={p.soft} />
        </View>
      ),
    },
  ];
  return (
    <Panel style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="cart" size={20} color={p.ink} />
        <Heading>To buy</Heading>
      </View>
      {rows.map((r) => (
        <View
          key={r.key}
          accessible
          accessibilityLabel={`${r.name}, ${spokenFabric(r.buy, system)}`}
          style={{
            flexDirection: stacked ? 'column' : 'row',
            alignItems: stacked ? 'flex-start' : 'center',
            gap: stacked ? 4 : 12,
          }}
        >
          {r.art}
          <Txt style={{ flex: stacked ? undefined : 1 }}>{r.name}</Txt>
          <Txt size={20} figure>
            {fabricText(r.buy, system)}
          </Txt>
        </View>
      ))}
      <Txt
        size={14}
        tone="soft"
      >{`${sizeText(plan.usable, system)} usable width${plan.spare > 0 ? `, ${plan.spare}% spare except backing` : ''}`}</Txt>
    </Panel>
  );
}

function StripSets({ plan, result }: { plan: Plan; result: CutPlan }) {
  const cloth = clothOf(plan.fabrics);
  const nameOf = (id: string): string => plan.fabrics.find((f) => f.id === id)?.name ?? '';
  return (
    <Panel>
      <Heading>Sew, then cut</Heading>
      {result.sets.map((s, i) => (
        <View
          key={i}
          accessible
          accessibilityLabel={`${setTitle(s)} of ${s.fabrics.map(nameOf).join(', ')}. ${setDetail(s, plan.system)}`}
          style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}
        >
          <View style={{ width: 52, borderRadius: 4, overflow: 'hidden' }}>
            {s.fabrics.map((f, n) => (
              <View key={n} style={{ height: 14, backgroundColor: cloth[f] }} />
            ))}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt bold>{setTitle(s)}</Txt>
            <Txt size={15} tone="soft">
              {setDetail(s, plan.system)}
            </Txt>
          </View>
        </View>
      ))}
    </Panel>
  );
}

/** Shown once, after the first cut. The system permission is asked only when the answer is yes. */
function ReminderOffer() {
  const p = usePalette();
  const accept = async (): Promise<void> => {
    const allowed = await allowNudges();
    saveSettings({ nudgeAsked: true, nudges: { cut: allowed, shop: allowed, hour: null } });
    refreshNudges();
    if (!allowed)
      Alert.alert('Notifications are off', 'You can allow them in the phone’s settings.', [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Open settings',
          onPress: () => {
            Linking.openSettings().catch(() => undefined);
          },
        },
      ]);
  };
  return (
    <Panel>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="bell" size={24} color={p.ink} />
        <Txt style={{ flex: 1 }}>
          A note about your next cut or what to buy, after a few quiet days?
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <ActionButton
          icon="check"
          label="Remind me"
          onPress={() => {
            void accept();
          }}
          style={{ backgroundColor: p.ground }}
        />
        <ActionButton
          icon="close"
          label="Not now"
          onPress={() => saveSettings({ nudgeAsked: true })}
        />
      </View>
    </Panel>
  );
}

/** Always holds the next cut, so nobody has to find their place in the list again. */
function NextBar({
  plan,
  result,
  bottom,
  onCut,
  onUndo,
  onShare,
}: {
  plan: Plan;
  result: CutPlan;
  bottom: number;
  onCut: (key: string) => void;
  onUndo: (key: string) => void;
  onShare: () => void;
}) {
  const p = usePalette();
  const sides = useSides();
  const stacked = useStacked();
  const next = nextCut(result, plan.cut);
  const last = lastCut(result, plan.cut);
  return (
    <View
      style={{
        ...sides,
        paddingTop: 12,
        paddingBottom: Math.max(bottom, 12),
        gap: 10,
        backgroundColor: p.panel,
        borderTopWidth: 1,
        borderColor: p.rule,
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          flex: stacked ? undefined : 1,
        }}
      >
        {next ? <Swatch fabric={next.fabric} /> : <Icon name="done" size={34} color={p.done} />}
        <View style={{ flex: 1 }}>
          <Txt size={14} tone={next ? 'marker' : 'done'} bold>
            {next ? `Next cut, ${next.fabric.name}` : 'Done'}
          </Txt>
          <Txt size={18} figure>
            {next ? cutTitle(next.line, plan.system) : 'Everything is cut'}
          </Txt>
        </View>
        {last ? (
          <IconButton icon="undo" label="Undo last cut" onPress={() => onUndo(last)} />
        ) : null}
      </View>
      {next ? (
        <ActionButton
          main
          icon="cut"
          label="Cut"
          spoken={`Mark as cut: ${cutTitle(next.line, plan.system)}, ${next.fabric.name}`}
          onPress={() => onCut(next.line.key)}
        />
      ) : (
        <ActionButton main icon="share" label="Share list" onPress={onShare} />
      )}
    </View>
  );
}
