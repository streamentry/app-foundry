import { useRef, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { parseCount } from '../src/domain/amount.ts';
import { addDays, dateOf, dateText } from '../src/domain/dates.ts';
import { closedDays, customersGuess } from '../src/domain/demand.ts';
import { MAX_NAME, editPlan, openDay, removeDay, savePitch, startPlan } from '../src/domain/truck.ts';
import { saved } from '../src/haptics.ts';
import { saveDraft, useTruck } from '../src/store.ts';
import { KeyboardFill } from '../src/ui/KeyboardFill.tsx';
import { Button, Chips, Field, Footer, IconButton, Label, Note, TimeStepper } from '../src/ui/kit.tsx';
import { sides, useInk } from '../src/ui/theme.ts';

const NEW = 'new';

export default function PlanForm() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const track = useTrack();
  const { truck, settings } = useTruck();
  const [day] = useState(() => openDay(truck));
  const [today] = useState(() => dateOf(Date.now()));
  const usual = closedDays(truck).find((d) => truck.pitches.some((x) => x.id === d.pitchId))?.pitchId ?? truck.pitches[0]?.id ?? NEW;
  const [pitchId, setPitchId] = useState(day?.pitchId ?? usual);
  const [name, setName] = useState('');
  const [typed, setTyped] = useState(day ? String(day.expected) : null);
  const pitch = truck.pitches.find((x) => x.id === pitchId);
  // After closing time, or once today is done, the next list is for tomorrow.
  const [date, setDate] = useState(() => {
    if (day) return day.date;
    const now = new Date();
    const over = pitch !== undefined && pitch.end > pitch.start && now.getHours() * 60 + now.getMinutes() >= pitch.end;
    return over || truck.days.some((d) => d.closedAt !== null && d.date === today) ? addDays(today, 1) : today;
  });
  const [start, setStart] = useState(day?.start ?? pitch?.start ?? 11 * 60);
  const [end, setEnd] = useState(day?.end ?? pitch?.end ?? 15 * 60);
  const [tried, setTried] = useState(false);
  const done = useRef(false);

  const guess = customersGuess(truck, pitchId, date);
  const customers = typed ?? (guess === null ? '' : String(guess));
  const expected = parseCount(customers);
  const choose = (id: string): void => {
    setPitchId(id);
    const next = truck.pitches.find((x) => x.id === id);
    if (next) { setStart(next.start); setEnd(next.end); }
  };
  const dates = [...new Set([...(day ? [day.date] : []), ...Array.from({ length: 7 }, (_, n) => addDays(today, n))])];

  const save = (): void => {
    setTried(true);
    // The sheet is still closing: a second tap must not plan twice.
    if (done.current || expected === null || start === end || (pitchId === NEW && !name.trim())) return;
    const newPitch = { id: randomUUID(), name, start, end, createdAt: Date.now() };
    const ok = act((t) => {
      const base = pitchId === NEW ? savePitch(t, newPitch, settings.cushion) : t;
      const input = { date, pitchId: pitchId === NEW ? newPitch.id : pitchId, expected, start, end };
      return day ? editPlan(base, day.id, input, settings.cushion) : startPlan(base, { ...input, id: randomUUID() }, settings.cushion);
    });
    if (!ok) return;
    done.current = true;
    saved();
    if (!day) track('feature_used', { feature: 'day_planned' });
    router.back();
  };
  const remove = (): void => Alert.alert('Delete this plan?', 'Ticks and counts for this day are lost. Finished days stay.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { if (day && act((t) => removeDay(t, day.id, settings.cushion))) { saveDraft(null); router.back(); } } },
  ]);

  return (
    <KeyboardFill>
      <Stack.Screen options={{ title: day ? 'Edit plan' : 'Plan a day', headerRight: day ? () => <IconButton icon="delete" label="Delete plan" tone={p.out} onPress={remove} /> : undefined }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, ...sides(inset), gap: 22 }}>
        <View style={{ gap: 8 }}>
          <Label>Where</Label>
          {truck.pitches.length > 0 ? <Chips name="Where" value={pitchId} onChange={choose} choices={[...truck.pitches.map((x) => ({ value: x.id, label: x.name })), { value: NEW, label: 'New pitch', icon: 'add' as const }]} /> : null}
          {pitchId === NEW ? <Field label="Pitch name" value={name} onChangeText={(v) => { setTried(false); setName(v); }} maxLength={MAX_NAME} autoCapitalize="words" placeholder="e.g. Canal Market" error={tried && !name.trim() ? 'Name the pitch.' : null} showError={tried} /> : null}
        </View>
        <View style={{ gap: 8 }}>
          <Label>When</Label>
          <Chips name="When" value={date} onChange={setDate} choices={dates.map((d) => ({ value: d, label: dateText(d, today) }))} />
        </View>
        <View style={{ gap: 6 }}>
          <Field big label="Customers expected" value={customers} onChangeText={(v) => { setTried(false); setTyped(v); }} keyboardType="number-pad" maxLength={5} placeholder="0" error={expected === null ? 'Enter a whole number, like 120.' : null} showError={tried} />
          {typed === null && guess !== null ? <Note tone="muted" icon="history">From your last days here</Note> : null}
        </View>
        <TimeStepper label="Opens" minute={start} onChange={setStart} />
        <View style={{ gap: 6 }}>
          <TimeStepper label="Closes" minute={end} onChange={setEnd} />
          {start === end ? <Note tone="out">Opening and closing time must differ.</Note> : end < start ? <Note tone="muted" icon="moon">Closes the next day</Note> : null}
        </View>
      </ScrollView>
      <Footer><Button icon="save" label={day ? 'Save' : 'Make list'} onPress={save} /></Footer>
    </KeyboardFill>
  );
}
