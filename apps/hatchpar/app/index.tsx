import { Alert, Linking, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReviewAtRest } from '@foundry/review-request';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { h24 } from '../src/clock.ts';
import { amountText, clockText, unitText, withUnit } from '../src/domain/amount.ts';
import { dateOf, dateText } from '../src/domain/dates.ts';
import { closedDays, totalOf } from '../src/domain/demand.ts';
import { isLargeText } from '../src/domain/growth.ts';
import { prepText } from '../src/domain/share.ts';
import { binLeftover, moreNeeded, openDay, setDone, spoiled } from '../src/domain/truck.ts';
import type { Day, Line } from '../src/domain/types.ts';
import { tick } from '../src/haptics.ts';
import { go, once } from '../src/nav.ts';
import { review } from '../src/review.ts';
import { shareText } from '../src/services/files.ts';
import { clearDelivered, refreshNudge, requestNudgePermission } from '../src/services/nudges.ts';
import { getSnapshot, setSettings, startOver, useTruck } from '../src/store.ts';
import { Pan } from '../src/ui/Pan.tsx';
import { Button, Card, Footer, Heading, IconButton, Note } from '../src/ui/kit.tsx';
import { CARD, useInk } from '../src/ui/theme.ts';
import { Figure, Glyph, Text } from '../src/ui/type.tsx';

const GAP = 12;
const TILE = 164;

export default function Prep() {
  const inset = useSafeAreaInsets();
  const { truck, settings, unreadable, blocked } = useTruck();
  const track = useTrack();
  useReviewAtRest(review, () => !blocked && unreadable === 0 && getSnapshot().settings.nudgeAsked);
  const day = openDay(truck);
  const last = closedDays(truck)[0];
  const today = dateOf(Date.now());
  const share = (): void => {
    if (!day) return;
    shareText(prepText(day, today, h24)).then((sent) => { if (sent) track('feature_used', { feature: 'list_shared' }); }).catch(() => Alert.alert('Could not share', 'Try again.'));
  };

  if (blocked) return <Unreadable />;
  return (
    <View style={{ flex: 1, paddingTop: inset.top }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingRight: 6 + inset.right, paddingLeft: 6 + inset.left }}>
        {day ? <IconButton icon="share" label="Share list" onPress={() => once(share)} /> : null}
        {last ? <IconButton icon="history" label="History" onPress={() => go('/history')} /> : null}
        {truck.items.length > 0 ? <IconButton icon="list" label="Menu" onPress={() => go('/menu')} /> : null}
        <IconButton icon="settings" label="Settings" onPress={() => go('/settings')} />
      </View>
      <ScrollView contentContainerStyle={{ paddingLeft: 16 + inset.left, paddingRight: 16 + inset.right, paddingBottom: 20, gap: 16, flexGrow: 1 }}>
        {unreadable > 0 ? <Note tone="out">{`${unreadable} ${unreadable === 1 ? 'record' : 'records'} could not be read and ${unreadable === 1 ? 'is' : 'are'} kept aside.`}</Note> : null}
        {day ? <Board day={day} today={today} /> : last ? <Rest last={last} today={today} offer={!settings.nudgeAsked} /> : <Start hasItems={truck.items.length > 0} />}
      </ScrollView>
      <Footer>
        {day && day.date > today ? <Button icon="share" label="Share list" onPress={() => once(share)} />
          : day ? <Button icon="check" label="Close day" onPress={() => go('/close')} />
          : truck.items.length > 0 ? <Button icon="calendar" label="Plan a day" onPress={() => go('/plan-form')} />
            : <Button icon="add" label="Add item" onPress={() => go('/item-form')} />}
        {!day && !last && truck.items.length > 0 ? <Button kind="soft" icon="add" label="Add item" onPress={() => go('/item-form')} /> : null}
      </Footer>
    </View>
  );
}

function Board({ day, today }: { day: Day; today: string }) {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const room = width - 32 - inset.left - inset.right;
  const columns = isLargeText(fontScale) ? 1 : Math.max(2, Math.floor((room + GAP) / (TILE + GAP)));
  const { truck, settings } = useTruck();
  const todo = day.lines.filter((l) => l.make > 0);
  const left = todo.filter((l) => !l.done || moreNeeded(l) > 0).length;
  const late = spoiled(truck, day, today);
  const bin = (l: Line): void => Alert.alert(`Record ${l.name} as binned?`, 'It is added to what was thrown away. You can correct that day in History.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Binned', onPress: () => act((t) => binLeftover(t, l.itemId, day.date, settings.cushion)) },
  ]);
  return (
    <>
      <Pressable onPress={() => go('/plan-form')} accessibilityRole="button" accessibilityLabel={`${day.pitchName}, ${dateText(day.date, today)}, ${clockText(day.start, h24)} to ${clockText(day.end, h24)}, ${day.expected} customers expected. Edit plan`}
        style={({ pressed }) => ({ gap: 4, opacity: pressed ? 0.6 : 1 })}>
        <Text style={{ color: p.muted, fontSize: 16, fontWeight: '700' }}>{`${dateText(day.date, today)}, ${clockText(day.start, h24)} to ${clockText(day.end, h24)}`}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Figure size={30} color={p.ink} style={{ flexShrink: 1 }}>{day.pitchName}</Figure>
          <Glyph name="edit" size={18} color={p.muted} weight="semibold" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Glyph name="people" size={17} color={p.muted} />
          <Text style={{ color: p.muted, fontSize: 16, fontWeight: '600', flexShrink: 1 }}>{`${day.expected} customers expected`}</Text>
        </View>
      </Pressable>
      {day.date < today ? <Note tone="out" icon="overdue">Close this day, or delete the plan if you did not trade.</Note> : null}
      {late.length > 0 ? (
        <Card tone="out" style={{ gap: 12 }}>
          <Note tone="out">{late.some((x) => x.lateNow) ? 'Past your limit, not counted' : 'Past your limit by then, not counted'}</Note>
          {late.map(({ line: l, carried, lateNow }) => (
            <View key={l.itemId} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              <Text style={{ flexGrow: 1, flexShrink: 1, flexBasis: 150, color: p.ink, fontSize: 16, fontWeight: '600' }}>{`${l.name}, ${withUnit(carried.milli, l.unit)} from ${dateText(carried.from, today)}`}</Text>
              {lateNow ? <Button kind="soft" icon="delete" label="Binned" spoken={`${l.name}: record as binned`} onPress={() => bin(l)} /> : null}
            </View>
          ))}
        </Card>
      ) : null}
      {left > 0 ? <Note tone="heat" icon="flame">{`${left} of ${todo.length} still to make`}</Note> : <Note tone="ready">{todo.length > 0 ? 'Everything is made' : 'Nothing to make'}</Note>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
        {day.lines.map((l) => <Tile key={l.itemId} day={day} line={l} width={(room - GAP * (columns - 1)) / columns - 0.01} />)}
      </View>
    </>
  );
}

/** One pan. A tap ticks it; the pencil opens the numbers behind it. */
function Tile({ day, line: l, width }: { day: Day; line: Line; width: number }) {
  const p = useInk();
  const idle = l.make === 0;
  const more = moreNeeded(l);
  const tone = l.done && more === 0 ? p.ready : p.heat;
  const open = (): void => go({ pathname: '/line', params: { id: l.itemId } });
  const toggle = (): void => { tick(); act((t) => setDone(t, day.id, l.itemId, !l.done)); };
  const stock = l.have > 0 ? `${withUnit(l.have, l.unit)} on hand` : 'None on hand';
  const say = `${l.name}. ${idle ? 'Nothing to make' : `Make ${withUnit(l.make, l.unit)}`}. ${more > 0 ? `${withUnit(more, l.unit)} more needed. ` : ''}${stock}`;
  return (
    <View style={{ width, borderRadius: CARD, backgroundColor: p.card, overflow: 'hidden' }}>
      <Pressable onPress={idle ? open : toggle} accessibilityRole={idle ? 'button' : 'checkbox'} accessibilityState={idle ? {} : { checked: l.done }} accessibilityLabel={say}
        style={({ pressed }) => ({ flexGrow: 1, padding: 14, gap: 10, backgroundColor: pressed ? p.press : 'transparent' })}>
        <Pan have={l.have} make={l.make} suggested={l.suggested} done={l.done} />
        <Text numberOfLines={3} style={{ color: p.ink, fontSize: 17, fontWeight: '700' }}>{l.name}</Text>
        <View style={{ marginTop: 'auto', paddingRight: 34 }}>
          {idle ? <Text style={{ color: l.have > 0 ? p.ready : p.muted, fontSize: 18, fontWeight: '800' }}>{l.have > 0 ? 'Enough' : 'Not making'}</Text> : (
            <>
              <Figure size={32} color={tone} numberOfLines={1} adjustsFontSizeToFit>{amountText(l.make)}</Figure>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Glyph name={more > 0 ? 'warning' : l.done ? 'done' : 'todo'} size={16} color={tone} weight="bold" />
                <Text style={{ color: tone, fontSize: 15, fontWeight: '700', flexShrink: 1 }}>{`${unitText(l.make, l.unit)}${l.done ? ' made' : ''}`}</Text>
              </View>
              {more > 0 ? <Text style={{ color: p.heat, fontSize: 15, fontWeight: '700' }}>{`${withUnit(more, l.unit)} more`}</Text> : null}
            </>
          )}
          <Text style={{ color: p.muted, fontSize: 14, fontWeight: '600' }}>{stock}</Text>
        </View>
      </Pressable>
      <View style={{ position: 'absolute', right: 2, bottom: 4 }}><IconButton icon="edit" label={`Edit ${l.name}`} tone={p.muted} onPress={open} /></View>
    </View>
  );
}

function Rest({ last, today, offer }: { last: Day; today: string; offer: boolean }) {
  const p = useInk();
  const lines = last.lines.filter((l) => l.out && totalOf(l) > 0);
  return (
    <>
      <View style={{ gap: 4 }}>
        <Text style={{ color: p.muted, fontSize: 16, fontWeight: '700' }}>{dateText(last.date, today)}</Text>
        <Figure size={30} color={p.ink} accessibilityRole="header">{last.pitchName}</Figure>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Glyph name="people" size={17} color={p.muted} />
          <Text style={{ color: p.muted, fontSize: 16, fontWeight: '600', flexShrink: 1 }}>{`${last.actual} customers, ${last.expected} expected`}</Text>
        </View>
      </View>
      {offer ? <Offer /> : null}
      <Card style={{ gap: 14 }}>
        {lines.length === 0 ? <Note tone="muted">Nothing was on board.</Note> : lines.map((l) => {
          const o = l.out!;
          return (
            <View key={l.itemId} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ width: 54 }}><Pan have={o.left} make={0} suggested={totalOf(l) - o.left} done height={40} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: p.ink, fontSize: 17, fontWeight: '700' }}>{l.name}</Text>
                {o.soldAt !== null ? <Note tone="out" icon="empty">{`Ran out at ${clockText(o.soldAt, h24)}`}</Note>
                  : o.left === 0 ? <Note tone="ready">None left at the end</Note>
                    : o.kept ? <Note tone="ready" icon="fridge">{`${withUnit(o.left, l.unit)} kept`}</Note> : <Note tone="muted" icon="delete">{`${withUnit(o.left, l.unit)} binned`}</Note>}
              </View>
            </View>
          );
        })}
      </Card>
    </>
  );
}

/** Asked once, after the first finished day, when there is something worth being reminded of. */
function Offer() {
  const p = useInk();
  const answer = async (yes: boolean): Promise<void> => {
    const on = yes && (await requestNudgePermission());
    const s = getSnapshot().settings;
    setSettings({ ...s, nudgeAsked: true, nudges: { ...s.nudges, close: on, plan: on, short: on } });
    refreshNudge();
    if (yes && !on) Alert.alert('Notifications are off', 'Allow them for Hatchpar in system settings, then turn reminders on in Settings.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Open settings', onPress: () => void Linking.openSettings() }]);
  };
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Glyph name="bell" size={24} color={p.ink} />
        <Text style={{ flex: 1, color: p.ink, fontSize: 16 }}>Reminders to count leftovers, plan your usual days and spot repeat sell-outs?</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button kind="soft" icon="bell" label="Turn on" spoken="Turn on reminders" onPress={() => void answer(true)} />
        <Button kind="soft" icon="close" label="No thanks" onPress={() => void answer(false)} />
      </View>
    </Card>
  );
}

function Start({ hasItems }: { hasItems: boolean }) {
  const p = useInk();
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 22, paddingVertical: 24 }}>
      <View style={{ width: '100%', maxWidth: 320, flexDirection: 'row', gap: 14 }}>
        <View style={{ flex: 1 }}><Pan have={1} make={2} done={false} height={96} /></View>
        <View style={{ flex: 1 }}><Pan have={0} make={3} done height={96} /></View>
        <View style={{ flex: 1 }}><Pan have={1} make={1} suggested={3} done={false} height={96} /></View>
      </View>
      <Figure size={28} color={p.ink} accessibilityRole="header" style={{ textAlign: 'center' }}>How much to make?</Figure>
      <Text style={{ color: p.muted, fontSize: 17, textAlign: 'center', maxWidth: 340 }}>{hasItems ? 'Add the rest of the menu, or plan a day now.' : 'Add what you prep. Your own days teach it the amounts.'}</Text>
    </View>
  );
}

function Unreadable() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const fresh = (): void => Alert.alert('Start again from empty?', 'The unreadable data stays on this device but the app cannot show it.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Start again', style: 'destructive', onPress: () => {
      const result = startOver();
      if (result === 'failed') { Alert.alert('That did not work', 'Free up storage, then try again.'); return; }
      if (result === 'readable') Alert.alert('Your records are back', 'They could be read this time. Nothing was set aside.');
      else clearDelivered();
      refreshNudge();
    } },
  ]);
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24, paddingTop: inset.top }}>
      <Glyph name="warning" size={54} color={p.out} />
      <Heading>Your records could not be read</Heading>
      <Text style={{ color: p.muted, fontSize: 16, textAlign: 'center' }}>Nothing was changed. Close the app and open it again first.</Text>
      <Button kind="soft" icon="restore" label="Start again" onPress={fresh} />
    </View>
  );
}
