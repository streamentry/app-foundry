import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey } from './dates.ts';
import { demoPlants, demoRoute, demoShot } from './demo';
import { bySchedule, daysUntil, dueLabel, needsWater, snoozePlant, statusOf, thirst, waterPlant, type Plant } from './domain';
import { hapticSelection, hapticSuccess } from './haptics';
import { niceDay } from './format';
import { syncReminders } from './reminders';
import { review } from './review';
import { load, setDemo, updatePlant, useStore } from './store';
import { SPOT_ICON, display, numeric, statusLook, useTone, type Tone } from './theme';
import { Button, RoundButton } from './ui';

type Item = { kind: 'hero' } | { kind: 'section'; title: string } | { kind: 'plant'; plant: Plant };
interface Undo { name: string; before: Plant[]; verb: 'Watered' | 'Snoozed' }

function Hero({ t, plants, today, onWaterAll }: { t: Tone; plants: Plant[]; today: string; onWaterAll: () => void }) {
  const due = plants.filter((p) => needsWater(p, today));
  if (plants.length === 0) return null;
  if (due.length === 0) {
    const next = bySchedule(plants, today)[0]!;
    return (
      <View accessible accessibilityLabel={`All watered. Next: ${next.name}, ${dueLabel(next, today)}`}
        style={{ backgroundColor: t.okTint, borderRadius: 28, padding: 22, gap: 6, flexDirection: 'row', alignItems: 'center' }}>
        <Icon name="done" size={44} color={t.accent} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: t.ink, fontSize: 24, fontWeight: '800', fontFamily: display }}>All watered</Text>
          <Text style={{ color: t.muted, fontSize: 15 }}>Next: {next.name} · {dueLabel(next, today).toLowerCase()}</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={{ backgroundColor: t.accent, borderRadius: 28, padding: 22, gap: 14 }}>
      <View accessible accessibilityLabel={`${due.length} ${due.length === 1 ? 'plant needs' : 'plants need'} water today`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Text maxFontSizeMultiplier={1.3} style={{ color: t.onAccent, fontSize: 76, lineHeight: 80, fontWeight: '800', ...numeric }}>{due.length}</Text>
        <Text maxFontSizeMultiplier={1.6} style={{ color: t.onAccent, fontSize: 18, fontWeight: '600', paddingBottom: 12, flex: 1 }}>
          {due.length === 1 ? 'plant needs' : 'plants need'} water
        </Text>
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {due.slice(0, 12).map((p) => <Icon key={p.id} name="drop" size={20} color={t.onAccent} />)}
      </View>
      <Pressable onPress={onWaterAll} accessibilityRole="button" accessibilityLabel={due.length === 1 ? `Water ${due[0]!.name}` : `Water all ${due.length} plants`}
        style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, backgroundColor: t.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.9 : 1 })}>
        <Icon name="drop" size={20} color={t.accent} />
        <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800', fontFamily: display }}>Water all</Text>
      </Pressable>
    </View>
  );
}

function PlantRow({ t, plant, today, onWater, onSnooze, onOpen }: { t: Tone; plant: Plant; today: string; onWater: (p: Plant) => void; onSnooze: (p: Plant) => void; onOpen: (p: Plant) => void }) {
  const status = statusOf(plant, today);
  const look = statusLook(status, t);
  const done = plant.history.includes(today);
  const fill = Math.min(1, thirst(plant, today));
  const label = `${plant.name}, ${dueLabel(plant, today)}, every ${plant.intervalDays} days`;
  const actions: { name: string; label?: string }[] = [
    ...(done ? [] : [{ name: 'water', label: 'Water' }]),
    ...(needsWater(plant, today) && !done ? [{ name: 'snooze', label: 'Snooze a day' }] : []),
    { name: 'activate' },
  ];
  const extra = actions.filter((a) => a.name !== 'activate').map((a) => a.name);
  const hint = extra.length ? `Opens the plant. Actions: ${extra.join(', ')}.` : 'Edit plant';
  return (
    <Pressable onPress={() => onOpen(plant)} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint}
      accessibilityActions={actions}
      onAccessibilityAction={(e) => {
        const a = e.nativeEvent.actionName;
        if (a === 'water') onWater(plant);
        else if (a === 'snooze') onSnooze(plant);
        else if (a === 'activate') onOpen(plant);
      }}
      style={({ pressed }) => ({ backgroundColor: t.card, borderRadius: 22, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.92 : 1 })}>
      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={SPOT_ICON[plant.spot]} size={26} color={look.fg} />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Text numberOfLines={1} style={{ color: t.ink, fontSize: 18, fontWeight: '700', fontFamily: display }}>{plant.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={look.icon} size={15} color={look.fg} />
          <Text numberOfLines={1} style={{ color: look.fg, fontSize: 14, fontWeight: '700' }}>{dueLabel(plant, today)}</Text>
          <Text numberOfLines={1} style={{ color: t.muted, fontSize: 14 }}>· every {plant.intervalDays}d</Text>
        </View>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: status === 'late' ? t.lateTint : t.okTint, overflow: 'hidden' }}>
          <View style={{ height: 6, width: `${Math.round(fill * 100)}%`, backgroundColor: status === 'late' ? t.late : t.accent, borderRadius: 3 }} />
        </View>
      </View>
      {done
        ? <View accessible accessibilityLabel={`${plant.name} watered today`} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="done" size={28} color={t.accent} /></View>
        : <RoundButton t={t} icon="drop" fill label={`Water ${plant.name}`} onPress={() => onWater(plant)} />}
    </Pressable>
  );
}

function Empty({ t, onAdd }: { t: Tone; onAdd: () => void }) {
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingVertical: 48, paddingHorizontal: 24 }}>
      <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: t.okTint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="leaf" size={56} color={t.accent} />
      </View>
      <Text style={{ color: t.ink, fontSize: 24, fontWeight: '800', fontFamily: display }}>No plants yet</Text>
      <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center' }}>Add one and get a reminder when it is thirsty.</Text>
      <Button t={t} icon="add" label="Add plant" onPress={onAdd} />
    </View>
  );
}

export default function LeafApp() {
  const t = useTone();
  const router = useRouter();
  const { ready, plants, settings } = useStore();
  const [today, setToday] = useState(() => dayKey(new Date()));
  const [undo, setUndo] = useState<Undo | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // False as soon as the user starts another action or leaves the screen; gates the review request.
  const idle = useRef(true);

  useEffect(() => {
    const shot = demoShot();
    if (shot) { setDemo(demoPlants(shot)); const r = demoRoute(); if (r) setTimeout(() => router.push(r as never), 300); } else void load();
  }, [router]);
  // A new day starts while the app is open or in the background.
  useFocusEffect(useCallback(() => { setToday(dayKey(new Date())); }, []));
  useFocusEffect(useCallback(() => () => { idle.current = false; }, []));
  useEffect(() => { if (ready) void syncReminders(plants, settings.reminders, settings.hour).catch(() => undefined); }, [ready, plants, settings]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const items = useMemo<Item[]>(() => {
    const sorted = bySchedule(plants, today);
    const due = sorted.filter((p) => daysUntil(p, today) <= 0);
    const rest = sorted.filter((p) => daysUntil(p, today) > 0);
    const out: Item[] = [{ kind: 'hero' }];
    if (due.length) out.push({ kind: 'section', title: 'Water now' }, ...due.map((plant): Item => ({ kind: 'plant', plant })));
    if (rest.length) out.push({ kind: 'section', title: due.length ? 'Coming up' : 'Your plants' }, ...rest.map((plant): Item => ({ kind: 'plant', plant })));
    return out;
  }, [plants, today]);

  const showUndo = (u: Undo) => {
    if (timer.current) clearTimeout(timer.current);
    // A replaced watering can no longer be undone, so it counts now.
    if (undo?.verb === 'Watered') review.completed();
    setUndo(u);
    timer.current = setTimeout(() => {
      setUndo(null);
      if (u.verb !== 'Watered') return;
      // One watering (or Water all) counts once its undo bar has gone; ask only if nothing happened since.
      review.completed();
      review.atRest(() => idle.current);
    }, 6000);
  };
  const settle = () => {
    idle.current = true;
  };
  const water = (p: Plant) => {
    idle.current = false;
    hapticSuccess();
    updatePlant(p.id, (cur) => waterPlant(cur, today));
    showUndo({ name: p.name, before: [p], verb: 'Watered' });
    settle();
  };
  const waterAll = () => {
    const due = plants.filter((p) => needsWater(p, today) && !p.history.includes(today));
    if (!due.length) return;
    idle.current = false;
    hapticSuccess();
    for (const p of due) updatePlant(p.id, (cur) => waterPlant(cur, today));
    showUndo({ name: due.length === 1 ? due[0]!.name : `${due.length} plants`, before: due, verb: 'Watered' });
    settle();
  };
  const snooze = (p: Plant) => {
    idle.current = false;
    hapticSelection();
    updatePlant(p.id, (cur) => snoozePlant(cur, today));
    showUndo({ name: p.name, before: [p], verb: 'Snoozed' });
  };
  const takeBack = () => {
    if (!undo) return;
    idle.current = false;
    if (timer.current) clearTimeout(timer.current);
    for (const p of undo.before) updatePlant(p.id, () => p);
    setUndo(null);
  };
  const add = () => { idle.current = false; router.push('/plant'); };
  const open = (p: Plant) => { idle.current = false; router.push({ pathname: '/plant', params: { id: p.id } }); };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>{niceDay(today).toUpperCase()}</Text>
          <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 30, fontWeight: '800', fontFamily: display }}>Today</Text>
        </View>
        <RoundButton t={t} icon="add" label="Add plant" onPress={add} />
        <RoundButton t={t} icon="settings" label="Settings" onPress={() => { idle.current = false; router.push('/settings'); }} />
      </View>
      {ready && plants.length === 0 ? <Empty t={t} onAdd={add} /> : (
        <FlashList
          data={items}
          keyExtractor={(i) => (i.kind === 'plant' ? i.plant.id : i.kind === 'section' ? 's-' + i.title : 'hero')}
          getItemType={(i) => i.kind}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
          maxItemsInRecyclePool={20}
          renderItem={({ item }) => {
            if (item.kind === 'hero') return <View style={{ paddingBottom: 12 }}><Hero t={t} plants={plants} today={today} onWaterAll={waterAll} /></View>;
            if (item.kind === 'section') return <Text accessibilityRole="header" style={{ color: t.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1, paddingTop: 8, paddingBottom: 8, paddingStart: 4 }}>{item.title.toUpperCase()}</Text>;
            return <View style={{ paddingBottom: 10 }}><PlantRow t={t} plant={item.plant} today={today} onWater={water} onSnooze={snooze} onOpen={open} /></View>;
          }}
        />
      )}
      {undo ? (
        <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 16, right: 16, bottom: 28, backgroundColor: t.ink, borderRadius: 18, paddingLeft: 18, paddingRight: 6, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name={undo.verb === 'Snoozed' ? 'clock' : 'drop'} size={18} color={t.bg} />
          <Text numberOfLines={1} style={{ flex: 1, color: t.bg, fontSize: 16, fontWeight: '600' }}>{undo.verb} {undo.name}</Text>
          <Pressable onPress={takeBack} accessibilityRole="button" accessibilityLabel={undo.verb === 'Snoozed' ? 'Undo snooze' : 'Undo watering'} style={{ minHeight: 48, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="undo" size={18} color={t.bg} />
            <Text style={{ color: t.bg, fontSize: 16, fontWeight: '800' }}>Undo</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
