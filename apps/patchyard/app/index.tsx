import { useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import { useReviewAtRest } from '@foundry/review-request';
import { workOut } from '../src/core/cutlist.ts';
import { areaText } from '../src/core/measure.ts';
import { newPlan, type Plan } from '../src/core/plan.ts';
import { tallyOf } from '../src/core/progress.ts';
import { review } from '../src/review.ts';
import { reload, useStore } from '../src/store.ts';
import { ActionButton, Blank, IconButton, Note, Txt } from '../src/ui/kit.tsx';
import { Thumb } from '../src/ui/Quilt.tsx';
import { GUTTER, RADIUS, usePalette, useSides, useStacked } from '../src/ui/theme.ts';

const SAMPLE = newPlan('in', 'sample', 'Sample', 0);

export default function Plans() {
  const p = usePalette();
  const inset = useSafeAreaInsets();
  const sides = useSides();
  const { plans, unreadable, blocked } = useStore();
  useReviewAtRest(review, () => !blocked && unreadable === 0);
  const renderItem = useCallback(({ item }: { item: Plan }) => <PlanRow plan={item} />, []);
  return (
    <View style={{ flex: 1, paddingTop: inset.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 6,
          ...sides,
          paddingEnd: sides.paddingEnd - 12,
        }}
      >
        <Txt accessibilityRole="header" size={34} figure style={{ flex: 1 }}>
          Plans
        </Txt>
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {blocked ? (
        <Blank
          art={<Icon name="warning" size={56} color={p.alert} />}
          title="Plans could not be read"
          hint="Nothing was changed on this phone."
        >
          <ActionButton main icon="restore" label="Try again" onPress={reload} />
        </Blank>
      ) : (
        <>
          {unreadable > 0 ? (
            <View style={{ ...sides, paddingBottom: 10 }}>
              <Note
                icon="warning"
                tone="alert"
              >{`${unreadable} saved ${unreadable === 1 ? 'plan' : 'plans'} cannot be read. Kept on this phone.`}</Note>
            </View>
          ) : null}
          <FlashList
            data={plans}
            renderItem={renderItem}
            keyExtractor={(x) => x.id}
            contentContainerStyle={{ ...sides, paddingBottom: 16 }}
            ListEmptyComponent={
              <Blank
                art={<Thumb plan={SAMPLE} side={148} />}
                title="What size quilt?"
                hint="Pick a size and a block. The cutting list follows."
              />
            }
          />
          <View style={{ ...sides, paddingTop: 8, paddingBottom: Math.max(inset.bottom, 14) }}>
            <ActionButton main icon="add" label="New plan" onPress={() => router.push('/edit')} />
          </View>
        </>
      )}
    </View>
  );
}

function PlanRow({ plan }: { plan: Plan }) {
  const p = usePalette();
  const stacked = useStacked();
  const { size, blocks, tally } = useMemo(() => {
    const result = workOut(plan);
    const { width, height, across, down } = result.grid;
    return {
      size: areaText(width, height, plan.system),
      blocks: `${across} × ${down} blocks`,
      tally: tallyOf(plan, result),
    };
  }, [plan]);
  const done = tally.cut === tally.total;
  const status = done
    ? 'All cut'
    : tally.cut === 0
      ? 'Not cut yet'
      : `${tally.cut} of ${tally.total} cut`;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/plan/[id]', params: { id: plan.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${plan.name}. ${size}, ${blocks}. ${status}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        padding: 12,
        marginBottom: 12,
        borderRadius: RADIUS,
        backgroundColor: pressed ? p.press : p.panel,
      })}
    >
      {stacked ? null : <Thumb plan={plan} side={84} />}
      <View style={{ flex: 1, gap: 4 }}>
        <Txt size={20} figure numberOfLines={stacked ? undefined : 1}>
          {plan.name}
        </Txt>
        <Txt size={15} tone="soft">
          {size}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={done ? 'done' : 'cut'} size={15} color={done ? p.done : p.soft} />
          <Txt size={15} tone={done ? 'done' : 'soft'}>
            {status}
          </Txt>
        </View>
        <View
          style={{
            height: 5,
            borderRadius: 3,
            backgroundColor: p.rule,
            marginEnd: GUTTER,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${(100 * tally.cut) / tally.total}%`,
              height: 5,
              backgroundColor: p.done,
            }}
          />
        </View>
      </View>
    </Pressable>
  );
}
