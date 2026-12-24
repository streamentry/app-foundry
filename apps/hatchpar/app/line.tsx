import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { act } from '../src/act.ts';
import { MAX_MILLI, WHY, amountText, parseAmount, roughly, unitText, withUnit } from '../src/domain/amount.ts';
import { dateOf, dateText } from '../src/domain/dates.ts';
import { carry, learn } from '../src/domain/demand.ts';
import { moreNeeded, openDay, resetHave, setDone, setHave, setMake } from '../src/domain/truck.ts';
import type { Item, Line } from '../src/domain/types.ts';
import { useTruck } from '../src/store.ts';
import { DemandBars } from '../src/ui/DemandBars.tsx';
import { KeyboardFill } from '../src/ui/KeyboardFill.tsx';
import { Pan } from '../src/ui/Pan.tsx';
import { Button, Card, Field, Footer, Heading, Note, Stepper } from '../src/ui/kit.tsx';
import { sides, useInk } from '../src/ui/theme.ts';
import { Text } from '../src/ui/type.tsx';

export default function LineSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { truck } = useTruck();
  const day = openDay(truck);
  const line = day?.lines.find((l) => l.itemId === id);
  const item = truck.items.find((i) => i.id === id);
  if (!day || !line || !item) return <Stack.Screen options={{ title: 'Not on this list' }} />;
  return <Sheet dayId={day.id} pitchId={day.pitchId} date={day.date} expected={day.expected} line={line} item={item} />;
}

function Sheet({ dayId, pitchId, date, expected, line, item }: { dayId: string; pitchId: string; date: string; expected: number; line: Line; item: Item }) {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { truck, settings } = useTruck();
  const [have, setHaveText] = useState(amountText(line.have));
  const parsed = parseAmount(have, line.unit);
  const typeHave = (v: string): void => {
    setHaveText(v);
    const next = parseAmount(v, line.unit);
    // Saved as it is typed: the amount to make follows at once.
    if (next.ok && next.milli !== line.have) act((t) => setHave(t, dayId, item.id, next.milli, settings.cushion));
  };
  // Leaving with an empty or unreadable field puts back what was there, not the last half-typed number.
  const [before] = useState(line);
  const bad = useRef(false);
  useEffect(() => { bad.current = !parsed.ok; }, [parsed.ok]);
  useEffect(() => () => {
    if (bad.current) act((t) => (before.counted ? setHave(t, dayId, before.itemId, before.have, settings.cushion) : resetHave(t, dayId, before.itemId, settings.cushion)));
    // Runs once, on leaving: what it needs was fixed when the sheet opened.
  }, []);
  const l = learn(truck, item, pitchId);
  const samples = l.used;
  const ranOut = samples.filter((s) => s.soldOut).length;
  const carried = carry(truck, item, date);
  const today = dateOf(Date.now());
  const auto = carried && !carried.late ? carried.milli : 0;
  const more = moreNeeded(line);
  const from = l.source === 'guess' ? 'your own guess' : `${samples.length} ${samples.length === 1 ? 'day' : 'days'}${l.source === 'pitch' ? ' at this pitch' : ' at all pitches'}`;
  const step = (by: 1 | -1): void => { act((t) => setMake(t, dayId, item.id, Math.min(MAX_MILLI, Math.max(0, line.make + by * item.batch)))); };
  return (
    <KeyboardFill>
      <Stack.Screen options={{ title: item.name }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, ...sides(inset), gap: 22 }}>
        <Pan have={line.have} make={line.make} suggested={line.suggested} done={line.done} height={104} />
        <View style={{ gap: 6 }}>
          <Field big label="On hand" value={have} onChangeText={typeHave} keyboardType="decimal-pad" suffix={unitText(line.have, line.unit)} selectTextOnFocus maxLength={9} error={parsed.ok ? null : WHY[parsed.why]} />
          {carried?.late ? <Note tone="out">{`${withUnit(carried.milli, item.unit)} from ${dateText(carried.from, today)} is past your limit${line.counted && line.have > 0 ? '. Check what you counted.' : ', so it is not counted.'}`}</Note>
            : carried && !line.counted ? <Note tone="muted" icon="fridge">{`Kept from ${dateText(carried.from, today)}`}</Note> : null}
          {line.counted && line.have !== auto ? <Button kind="soft" icon="undo" label={`Back to ${amountText(auto)}`} spoken={`Back to ${withUnit(auto, item.unit)}, from the last service`} onPress={() => { if (act((t) => resetHave(t, dayId, item.id, settings.cushion))) setHaveText(amountText(auto)); }} /> : null}
        </View>
        <View style={{ gap: 6 }}>
          <Stepper label="Make" text={withUnit(line.make, line.unit)} onStep={step} canLess={line.make > 0} canMore={line.make < MAX_MILLI} />
          {more > 0 ? <Note tone="heat">{`${withUnit(more, item.unit)} more needed since it was made`}</Note> : null}
          {line.custom ? <Button kind="soft" icon="undo" label={`Use ${amountText(line.suggested)}`} spoken={`Use the suggestion, ${withUnit(line.suggested, line.unit)}`} onPress={() => act((t) => setMake(t, dayId, item.id, null))} /> : null}
        </View>
        <Card style={{ gap: 14 }}>
          <Heading>Why this much</Heading>
          {samples.length > 0 ? <DemandBars samples={samples} unit={item.unit} today={today} /> : null}
          <Text style={{ color: p.ink, fontSize: 16 }}>{`${roughly(l.rate, item.unit)} per 100 customers, from ${from}. For ${expected}, plus ${settings.cushion}% spare, in batches of ${withUnit(item.batch, item.unit)}.`}</Text>
          {l.rate === 0 && line.have === 0 ? <Note tone="out" icon="empty">Nobody took it last time. One batch keeps it on offer.</Note> : null}
          {samples.length > 1 ? <Note tone="muted" icon="chart">{`Between ${roughly(l.low, item.unit)} and ${roughly(l.high, item.unit)}`}</Note> : null}
          {ranOut > 0 ? <Note tone="out" icon="empty">{`Ran out ${ranOut === 1 ? 'once' : `${ranOut} times`}. Demand after that is estimated as if customers came evenly.`}</Note> : null}
          {samples.some((s) => s.capped) ? <Note tone="muted">It once ran out very early. That day counts as four times what you had, no more.</Note> : null}
        </Card>
      </ScrollView>
      <Footer>
        <Button icon={line.make > 0 && !line.done ? 'check' : 'done'} label={line.make > 0 && !line.done ? 'Made' : 'Done'} disabled={!parsed.ok}
          onPress={() => { if (line.make > 0 && !line.done && !act((t) => setDone(t, dayId, item.id, true))) return; router.back(); }} />
      </Footer>
    </KeyboardFill>
  );
}
