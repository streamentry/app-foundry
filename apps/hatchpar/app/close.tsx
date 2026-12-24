import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { parseAmount, parseCount, unitText, withUnit } from '../src/domain/amount.ts';
import { asClosed, canBeMixed, check, finish, firstTime, onBoard, resume, startClosing, type Answer } from '../src/domain/closing.ts';
import { dateOf, dateText } from '../src/domain/dates.ts';
import { totalOf } from '../src/domain/demand.ts';
import { binLeftover, closeDay, openDay, removeDay, setAllDone, spoiled } from '../src/domain/truck.ts';
import type { Day, Line } from '../src/domain/types.ts';
import { saved } from '../src/haptics.ts';
import { review } from '../src/review.ts';
import { readDraft, saveDraft, useTruck } from '../src/store.ts';
import { KeyboardFill } from '../src/ui/KeyboardFill.tsx';
import { Pan } from '../src/ui/Pan.tsx';
import { Button, Card, Chips, Field, Footer, IconButton, Label, Note, TimeStepper } from '../src/ui/kit.tsx';
import { sides, useInk } from '../src/ui/theme.ts';
import { Figure, Text } from '../src/ui/type.tsx';

export default function CloseScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { truck } = useTruck();
  const day = id ? truck.days.find((d) => d.id === id) : openDay(truck);
  if (!day) return <Stack.Screen options={{ title: 'Day closed' }} />;
  return <Count key={day.id} day={day} />;
}

function Count({ day: planned }: { day: Day }) {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const track = useTrack();
  const { truck, settings } = useTruck();
  const today = dateOf(Date.now());
  const fixing = planned.closedAt !== null;
  const [form, setForm] = useState(() => (fixing ? startClosing(planned) : resume(planned, readDraft())));
  const day = asClosed(planned, form);
  const [tried, setTried] = useState(false);
  const done = useRef(false);
  // A call in the middle of the count must not cost the count.
  useEffect(() => { if (!fixing && !done.current) saveDraft(JSON.stringify(form)); }, [form, fixing]);
  const lines = onBoard(day);
  const unticked = day.lines.filter((l) => l.make > 0 && !l.done);
  const { actual, outs, missing } = finish(planned, form);
  const set = (itemId: string, change: Partial<Answer>): void => { setTried(false); setForm((f) => ({ ...f, answers: { ...f.answers, [itemId]: { ...f.answers[itemId]!, ...change } } })); };

  const late = fixing ? [] : spoiled(truck, planned, today).filter((x) => x.lateNow);
  const commit = (binned: boolean): void => {
    if (done.current || !act((t) => closeDay(binned ? late.reduce((x, { line }) => binLeftover(x, line.itemId, day.date, settings.cushion), t) : t, day.id, { actual: actual!, end: form.end, outs, made: form.made }, Date.now(), settings.cushion))) return;
    done.current = true;
    if (!fixing) { saveDraft(null); review.completed(); track('feature_used', { feature: 'day_closed' }); }
    saved();
    router.back();
  };
  /** The last chance to say what became of old leftovers: after this day they are no longer asked about. */
  const finishUp = (): void => {
    if (late.length === 0) { commit(false); return; }
    Alert.alert('Old leftovers', `${late.map((x) => `${x.line.name}, ${withUnit(x.carried.milli, x.line.unit)}`).join('; ')} past your limit. Were they binned?`, [
      { text: 'Go back', style: 'cancel' }, { text: 'No', onPress: () => commit(false) }, { text: 'Binned', onPress: () => commit(true) },
    ]);
  };
  const save = (): void => {
    setTried(true);
    if (actual === null || missing > 0 || form.end === day.start) return;
    if (fixing || unticked.length === 0) { finishUp(); return; }
    Alert.alert('Close without these?', `${unticked.map((l) => l.name).join(', ')} ${unticked.length === 1 ? 'was' : 'were'} not ticked, so ${unticked.length === 1 ? 'it counts' : 'they count'} as not made.`, [{ text: 'Go back', style: 'cancel' }, { text: 'Close day', onPress: finishUp }]);
  };
  const remove = (): void => Alert.alert('Delete this day?', 'The lists stop learning from it. This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { if (act((t) => removeDay(t, day.id, settings.cushion))) router.back(); } },
  ]);
  const problem = form.end === day.start ? 'Opening and closing time must differ.' : actual === null ? 'Enter how many customers you served.' : missing > 0 ? `${missing} ${missing === 1 ? 'item needs' : 'items need'} an answer.` : null;

  return (
    <KeyboardFill>
      <Stack.Screen options={{ title: fixing ? 'Correct day' : 'Close day', headerRight: fixing ? () => <IconButton icon="delete" label="Delete day" tone={p.out} onPress={remove} /> : undefined }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, ...sides(inset), gap: 16 }}>
        <View>
          <Text style={{ color: p.muted, fontSize: 16, fontWeight: '700' }}>{dateText(day.date, today)}</Text>
          <Figure size={28} color={p.ink} accessibilityRole="header">{day.pitchName}</Figure>
        </View>
        <Field big label="Customers served" value={form.customers} onChangeText={(customers) => { setTried(false); setForm((f) => ({ ...f, customers })); }} keyboardType="number-pad" maxLength={5} placeholder={`Expected ${day.expected}`}
          error={parseCount(form.customers) === null ? 'Enter a whole number, like 120.' : null} showError={tried} />
        <TimeStepper label="Really closed at" minute={form.end} onChange={(end) => { setTried(false); setForm((f) => ({ ...f, end })); }} />
        {form.end < day.start ? <Note tone="muted" icon="moon">Closes the next day</Note> : null}
        {unticked.length > 0 ? (
          <Card tone="heat" style={{ gap: 12 }}>
            <Note tone="heat">{fixing ? `${unticked.length} recorded as not made` : `${unticked.length} not ticked as made`}</Note>
            {fixing ? unticked.map((l) => <View key={l.itemId} style={{ gap: 6 }}><Text style={{ color: p.ink, fontSize: 16 }}>{l.name}</Text><Button kind="soft" icon="check" label="Was made" spoken={`${l.name} was made`} onPress={() => setForm((f) => ({ ...f, made: [...f.made, l.itemId] }))} /></View>)
              : <><Text style={{ color: p.ink, fontSize: 16 }}>{unticked.map((l) => l.name).join(', ')}</Text><Button kind="soft" icon="check" label="All made" onPress={() => act((t) => setAllDone(t, day.id))} /></>}
          </Card>
        ) : null}
        {lines.map((l) => <Result key={l.itemId} day={day} line={l} answer={form.answers[l.itemId]!} set={(c) => set(l.itemId, c)} showError={tried} today={today} />)}
        {lines.length === 0 ? <Note tone="muted">Nothing was on board.</Note> : null}
      </ScrollView>
      <Footer>
        {tried && problem ? <Note live tone="out">{problem}</Note> : null}
        <Button icon="check" label={fixing ? 'Save' : 'Close day'} onPress={save} />
      </Footer>
    </KeyboardFill>
  );
}

const HOW = [{ value: 'left', label: 'Some left' }, { value: 'even', label: 'Just enough' }, { value: 'out', label: 'Ran out' }] as const;

function Result({ day, line: l, answer: a, set, showError, today }: { day: Day; line: Line; answer: Answer; set: (c: Partial<Answer>) => void; showError: boolean; today: string }) {
  const p = useInk();
  const total = totalOf(l);
  const result = check(day, l, a);
  const amount = parseAmount(a.left, l.unit);
  const left = a.how === 'left' && amount.ok ? Math.min(total, amount.milli) : 0;
  const problem = result.ok ? null : result.why;
  const shownInField = a.how === 'left' && (!amount.ok || amount.milli > total);
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 72 }}><Pan have={left} make={0} suggested={a.how === null ? 0 : total - left} done height={48} /></View>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ color: p.ink, fontSize: 18, fontWeight: '800' }}>{l.name}</Text>
          <Text style={{ color: p.muted, fontSize: 15, fontWeight: '600' }}>{`Had ${withUnit(total, l.unit)}`}</Text>
        </View>
      </View>
      <Chips name={`${l.name}: how did it end?`} value={a.how} onChange={(how) => set({ how })} choices={HOW} />
      {a.how === 'left' ? (
        <>
          <Field label="Left over" value={a.left} onChangeText={(v) => set({ left: v })} keyboardType="decimal-pad" maxLength={9} placeholder="0" suffix={unitText(amount.ok ? amount.milli : 0, l.unit)} error={shownInField ? problem : null} showError={showError} />
          <Chips name={`${l.name}: kept or binned?`} value={a.kept === null ? null : a.kept ? 'keep' : 'bin'} onChange={(v) => set({ kept: v === 'keep' })} choices={[{ value: 'keep', label: 'Keep', icon: 'fridge' }, { value: 'bin', label: 'Bin', icon: 'delete' }]} />
          {a.kept && left > 0 && canBeMixed(l, left) ? (
            <View style={{ gap: 8 }}>
              <Label>{`Any of it from ${dateText(l.haveFrom!, today)}?`}</Label>
              <Chips name={`${l.name}: any of it from ${dateText(l.haveFrom!, today)}?`} value={a.old === null ? null : a.old ? 'yes' : 'no'} onChange={(v) => set({ old: v === 'yes' })} choices={[{ value: 'yes', label: 'Yes, some' }, { value: 'no', label: 'All fresh' }]} />
            </View>
          ) : null}
        </>
      ) : null}
      {a.how === 'out' ? <TimeStepper label="Ran out at" minute={a.soldAt} first={firstTime(day)} onChange={(soldAt) => set({ soldAt })} /> : null}
      {problem && !shownInField && (showError || (a.how === 'out' && a.soldAt !== null)) ? <Note live tone="out">{problem}</Note> : null}
    </Card>
  );
}
