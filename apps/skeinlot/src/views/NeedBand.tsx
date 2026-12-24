import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import type { NeedPlan } from '../domain/shelf.ts';
import { heldOnLot, holdPart, plan as planFor, release, saveNeed } from '../domain/stash.ts';
import { change, newId } from '../state/act.ts';
import { useKept } from '../state/keep.ts';
import { ALERT, DO, lotCheck, lotName, PROJECT, SPOKEN } from '../strings.ts';
import { Band } from '../ui/Band.tsx';
import { confirm } from '../ui/confirm.ts';
import { useBigText, useInk } from '../ui/look.ts';
import { IconButton, MainButton, SoftButton } from '../ui/press.tsx';
import { Dab, SkeinStrip } from '../ui/Skeins.tsx';
import { useOnceAtATime } from '../ui/useOnce.ts';
import { Words } from '../ui/Words.tsx';

const LOTS_DRAWN = 4;

/** One yarn of a project. The lot check is the largest text here, and what can be done about it follows. */
export function NeedBand({
  row: { need, yarn, plan },
  open,
  main,
}: {
  row: NeedPlan;
  open: boolean;
  main: boolean;
}) {
  const ink = useInk();
  const big = useBigText();
  const track = useTrack();
  const { stash } = useKept();
  const holds = stash.holds.filter((h) => h.needId === need.id);
  const lotOf = (id: string) => stash.lots.find((l) => l.id === id);
  const check = lotCheck(plan, need, (id) => lotOf(id)?.dyeLot ?? '');
  const about = { projectId: need.projectId, needId: need.id };

  const offered =
    plan.kind === 'one-lot' || plan.kind === 'switch'
      ? [plan.lot.lotId]
      : plan.kind === 'mix'
        ? plan.take.map((t) => t.lot.lotId)
        : plan.kind === 'short' && plan.best
          ? [plan.best.lotId]
          : [];
  const drawn = [...new Set([...holds.map((h) => h.lotId), ...offered])]
    .map(lotOf)
    .filter((l) => l !== undefined)
    .slice(0, LOTS_DRAWN);
  const once = useOnceAtATime();
  const canHold = plan.kind === 'one-lot' || plan.kind === 'switch' || plan.kind === 'mix';
  const act =
    plan.kind === 'switch'
      ? { label: DO.switchLot, spoken: SPOKEN.switchLot(plan.lot.dyeLot), icon: 'swap' as const }
      : { label: DO.hold, spoken: SPOKEN.hold(yarn.name), icon: 'pin' as const };
  const some =
    plan.kind === 'short' &&
    (need.oneLot
      ? (plan.best?.free ?? 0) > 0
      : stash.lots.some((l) => l.yarnId === need.yarnId && l.onHand > heldOnLot(stash, l.id)));
  const canMix = plan.kind === 'short' && need.oneLot && plan.mixWouldCover;

  const take = (): void => {
    const work = (): boolean =>
      change((s) => {
        const now = s.needs.find((n) => n.id === need.id);
        return now ? holdPart(s, now, planFor(s, now), newId) : { ok: false, fault: 'missing' };
      }, about);
    if (once(work)) track('feature_used', { feature: 'hold' });
  };
  const mix = (): void =>
    confirm(ALERT.mix, DO.mix, () => {
      once(() =>
        change((s) => {
          const free = saveNeed(s, { ...need, oneLot: false });
          if (!free.ok) return free;
          const any = { ...need, oneLot: false };
          return holdPart(free.stash, any, planFor(free.stash, any), newId);
        }, about),
      );
    });

  return (
    <Band gap={14}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[yarn.name, yarn.colour].filter((t) => t.trim() !== '').join(', ')}
          onPress={() => router.push({ pathname: '/yarn', params: { id: yarn.id } })}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 48,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Dab shade={yarn.shade} />
          <View style={{ flex: 1 }}>
            <Words set="name">{yarn.name}</Words>
            {yarn.colour.trim() ? <Words set="color">{yarn.colour}</Words> : null}
          </View>
        </Pressable>
        {open ? (
          <IconButton
            icon="edit"
            label={SPOKEN.editNeed(yarn.name)}
            onPress={() =>
              router.push({
                pathname: '/need-edit',
                params: { projectId: need.projectId, id: need.id },
              })
            }
          />
        ) : null}
      </View>
      {open ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ paddingTop: 4 }}>
            <Icon
              name={check.tone === 'yes' ? 'done' : 'warning'}
              size={26}
              color={ink[check.tone]}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Words set="answer" tone={check.tone}>
              {check.line}
            </Words>
            {check.also.map((line) => (
              <Words key={line}>{line}</Words>
            ))}
            <Words set="small" tone="soft">
              {PROJECT.needs(need)}
            </Words>
          </View>
        </View>
      ) : (
        <Words tone="soft">{PROJECT.usedOnly(need)}</Words>
      )}
      {open
        ? drawn.map((lot) => (
            <View key={lot.id} style={{ gap: 6 }}>
              <Words set="small" tone="soft">
                {lotName(lot.dyeLot)}
              </Words>
              <SkeinStrip
                tall
                onHand={lot.onHand}
                held={heldOnLot(stash, lot.id)}
                shade={yarn.shade}
                most={7}
              />
            </View>
          ))
        : null}
      {holds.map((h) => {
        const dyeLot = lotOf(h.lotId)?.dyeLot ?? '';
        return (
          <View key={h.id} style={{ gap: 8 }}>
            <Words>{PROJECT.held(h.amount, dyeLot)}</Words>
            <View style={{ flexDirection: big ? 'column' : 'row', flexWrap: 'wrap', gap: 10 }}>
              <SoftButton
                label={DO.useYarn}
                spoken={SPOKEN.useYarn(dyeLot)}
                icon="done"
                onPress={() => router.push({ pathname: '/knit', params: { id: h.id } })}
              />
              <SoftButton
                label={DO.letGo}
                spoken={SPOKEN.letGo(dyeLot)}
                icon="undo"
                tone="soft"
                onPress={() => once(() => change((s) => release(s, h.id), about))}
              />
            </View>
          </View>
        );
      })}
      {open && canHold && main ? <MainButton {...act} onPress={take} /> : null}
      {open && canHold && !main ? <SoftButton {...act} onPress={take} /> : null}
      {open && (some || canMix) ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {some ? (
            <SoftButton
              label={DO.holdPart}
              spoken={SPOKEN.holdPart(yarn.name)}
              icon="pin"
              onPress={take}
            />
          ) : null}
          {canMix ? <SoftButton label={DO.mix} icon="swap" onPress={mix} /> : null}
        </View>
      ) : null}
    </Band>
  );
}
