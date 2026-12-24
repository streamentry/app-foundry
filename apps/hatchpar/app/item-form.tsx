import { useRef, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { act } from '../src/act.ts';
import { UNITS, UNIT_IDS, WHY, amountText, parseAmount, type Parsed } from '../src/domain/amount.ts';
import { dateOf } from '../src/domain/dates.ts';
import { samplesOf } from '../src/domain/demand.ts';
import { MAX_NAME, addItem, isUsed, removeItem, updateItem } from '../src/domain/truck.ts';
import type { Unit } from '../src/domain/types.ts';
import { saved } from '../src/haptics.ts';
import { useTruck } from '../src/store.ts';
import { DemandBars } from '../src/ui/DemandBars.tsx';
import { KeyboardFill } from '../src/ui/KeyboardFill.tsx';
import { Button, Card, Chips, Field, Footer, Heading, IconButton, Label, Note } from '../src/ui/kit.tsx';
import { sides, useInk } from '../src/ui/theme.ts';

const KEEPS = [0, 1, 2, 3, 5, 7] as const;
const keepsText = (n: number): string => (n === 0 ? 'Same day' : n === 1 ? '1 day' : `${n} days`);
const above = (r: Parsed): string | null => (!r.ok ? WHY[r.why] : r.milli === 0 ? 'Use a number above zero.' : null);

export default function ItemForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { truck, settings } = useTruck();
  const item = truck.items.find((i) => i.id === id);
  const [name, setName] = useState(item?.name ?? '');
  const [unit, setUnit] = useState<Unit>(item?.unit ?? truck.items.at(-1)?.unit ?? 'portion');
  const [batch, setBatch] = useState(item ? amountText(item.batch) : '');
  const [guess, setGuess] = useState(item ? amountText(item.guess) : '');
  const [keeps, setKeeps] = useState(item?.keeps ?? 0);
  const [tried, setTried] = useState(false);
  const done = useRef(false);
  const locked = item !== undefined && isUsed(truck, item.id);
  const samples = item ? samplesOf(truck, item.id) : [];
  const size = parseAmount(batch, unit);
  // A guess is a rate, so "2.5 trays per 100" makes sense even for things that are counted.
  const rate = parseAmount(guess, 'kg');

  const save = (): void => {
    setTried(true);
    if (done.current || !name.trim() || above(size) || above(rate) || !size.ok || !rate.ok) return;
    const next = { id: item?.id ?? randomUUID(), name, unit, batch: size.milli, guess: rate.milli, keeps, createdAt: item?.createdAt ?? Date.now() };
    if (!act((t) => (item ? updateItem(t, next, settings.cushion) : addItem(t, next, settings.cushion)))) return;
    done.current = true;
    saved();
    router.back();
  };
  const remove = (): void => Alert.alert(`Delete ${item?.name ?? 'this item'}?`, 'It leaves the menu and the open list. Finished days keep it.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { if (item && act((t) => removeItem(t, item.id))) router.back(); } },
  ]);
  const edit = <T,>(set: (v: T) => void) => (v: T): void => { setTried(false); set(v); };

  return (
    <KeyboardFill>
      <Stack.Screen options={{ title: item ? 'Edit item' : 'New item', headerRight: item ? () => <IconButton icon="delete" label="Delete item" tone={p.out} onPress={remove} /> : undefined }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, ...sides(inset), gap: 22 }}>
        <Field label="What you prep" value={name} onChangeText={edit(setName)} autoFocus={!item} autoCapitalize="sentences" maxLength={MAX_NAME} placeholder="e.g. Pulled pork" error={tried && !name.trim() ? 'Name the item.' : null} showError={tried} />
        <View style={{ gap: 8 }}>
          <Label>Measured in</Label>
          {locked ? <Note tone="muted" icon="locked">{`${UNITS[unit].many}. Fixed once a day has used it.`}</Note> : <Chips name="Measured in" value={unit} onChange={setUnit} choices={UNIT_IDS.map((u) => ({ value: u, label: UNITS[u].many, spoken: UNITS[u].spoken }))} />}
        </View>
        <Field label="Made in batches of" value={batch} onChangeText={edit(setBatch)} keyboardType="decimal-pad" maxLength={9} placeholder="0" suffix={UNITS[unit].many} error={above(size)} showError={tried} />
        <Field label="Your guess per 100 customers" value={guess} onChangeText={edit(setGuess)} keyboardType="decimal-pad" maxLength={9} placeholder="0" suffix={UNITS[unit].many} error={above(rate)} showError={tried} />
        <View style={{ gap: 8 }}>
          <Label>Leftovers are used within</Label>
          <Chips name="Leftovers are used within" value={keeps} onChange={setKeeps} choices={[...new Set([...KEEPS, keeps])].sort((a, b) => a - b).map((n) => ({ value: n, label: keepsText(n) }))} />
          <Note tone="muted">Your call. Follow your food safety plan.</Note>
        </View>
        {samples.length > 0 ? <Card style={{ gap: 14 }}><Heading>Asked for per 100, all pitches</Heading><DemandBars samples={samples} unit={unit} today={dateOf(Date.now())} /></Card> : null}
      </ScrollView>
      <Footer><Button icon="save" label="Save" onPress={save} /></Footer>
    </KeyboardFill>
  );
}
