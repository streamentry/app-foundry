import { useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_NAME, addItem, updateItem } from '../src/domain/book.ts';
import { amountError, parseAmount } from '../src/domain/pack.ts';
import { UNITS, convert, unitsOf, type Dim, type UnitId } from '../src/domain/units.ts';
import { saved } from '../src/haptics.ts';
import { getSnapshot, setBook, useBook } from '../src/store.ts';
import { refreshNudge } from '../src/services/nudges.ts';
import { notSaved } from '../src/ui/notSaved.ts';
import { ActionButton, Field, Note, Stamps } from '../src/ui/kit.tsx';
import { KeyboardFill } from '../src/ui/KeyboardFill.tsx';
import { EDGE, sides, useInk } from '../src/ui/theme.ts';

const FIRST: Readonly<Record<Dim, UnitId>> = { weight: 'lb', volume: 'gal', count: 'each' };
const SERVING: Readonly<Record<Dim, UnitId>> = { weight: 'oz', volume: 'floz', count: 'each' };
const DIMS = [{ value: 'weight', label: 'Weight' }, { value: 'volume', label: 'Volume' }, { value: 'count', label: 'Count' }] as const;

export default function ItemForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { book } = useBook();
  const item = book.items.find((i) => i.id === id);
  const last = book.items.at(-1);
  const [name, setName] = useState(item?.name ?? '');
  const [dim, setDim] = useState<Dim>(item?.dim ?? 'weight');
  // A new item starts in the unit used for the last item of the same kind, so metric kitchens set it once.
  const usual = (d: Dim): UnitId => [...book.items].reverse().find((i) => i.dim === d)?.basis ?? FIRST[d];
  const [basis, setBasis] = useState<UnitId>(item?.basis ?? (last?.dim === 'weight' ? last.basis : usual('weight')));
  const [size, setSize] = useState(item?.serving ? String(item.serving.size) : '');
  const [servingUnit, setServingUnit] = useState<UnitId>(item?.serving?.unit ?? SERVING[item?.dim ?? 'weight']);
  const [tried, setTried] = useState(false);
  const done = useRef(false);
  const locked = (item?.quotes.length ?? 0) > 0;
  const badSize = amountError(size, servingUnit);

  const changeDim = (d: Dim): void => { setDim(d); setBasis(usual(d)); setServingUnit(SERVING[d]); };
  const save = (): void => {
    setTried(true);
    // The sheet is still closing: a second tap must not add the item twice.
    if (done.current || !name.trim() || badSize) return;
    const amount = parseAmount(size, servingUnit);
    const serving = amount === null ? null : { size: amount, unit: servingUnit };
    const need = item?.need == null ? null : item.dim === dim ? convert(item.need, item.basis, basis) : null;
    const newId = randomUUID();
    try {
      const next = { name, dim, basis, need, serving };
      if (!setBook(item ? updateItem(getSnapshot().book, item.id, next) : addItem(getSnapshot().book, next, newId, Date.now()))) { notSaved(); return; }
    } catch (e) {
      Alert.alert('Not saved', e instanceof Error ? e.message : 'Try again.');
      return;
    }
    done.current = true;
    saved();
    refreshNudge();
    router.back();
    if (!item) router.push({ pathname: '/item/[id]', params: { id: newId } });
  };

  return (
    <KeyboardFill>
      <Stack.Screen options={{ title: item ? 'Edit item' : 'New item' }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, ...sides(inset), gap: 22 }}>
        <Field label="Item" value={name} onChangeText={(v) => { setTried(false); setName(v); }} autoFocus={!item} autoCapitalize="sentences" maxLength={MAX_NAME} placeholder="Chicken thighs"
          error={tried && !name.trim() ? 'Name the item.' : null} showError={tried} />
        <View style={{ gap: 8 }}>
          <Text style={{ color: p.muted, fontSize: 14, fontWeight: '700' }}>Sold by</Text>
          {locked ? <Note tone="muted">{`${DIMS.find((d) => d.value === dim)!.label}. Fixed while it has prices.`}</Note> : <Stamps name="Sold by" value={dim} onChange={changeDim} choices={DIMS} />}
        </View>
        <View style={{ gap: 8 }}>
          <Text style={{ color: p.muted, fontSize: 14, fontWeight: '700' }}>Compare per</Text>
          <Stamps name="Compare per" value={basis} onChange={setBasis} choices={unitsOf(dim).map((u) => ({ value: u, label: UNITS[u].label, spoken: UNITS[u].spoken }))} />
        </View>
        <View style={{ gap: 8 }}>
          <Field label="Serving size" value={size} onChangeText={(v) => { setTried(false); setSize(v); }} keyboardType="decimal-pad" placeholder="Optional" suffix={UNITS[servingUnit].label} error={badSize === 'separator' ? 'Write 1000 without a comma or point.' : badSize ? 'Use a number, like 6.' : null} showError={tried} />
          {size.trim() !== '' ? <Stamps name="Serving unit" value={servingUnit} onChange={setServingUnit} choices={unitsOf(dim).map((u) => ({ value: u, label: UNITS[u].label, spoken: UNITS[u].spoken }))} /> : null}
        </View>
      </ScrollView>
      <View style={{ ...sides(inset), paddingTop: 10, paddingBottom: Math.max(inset.bottom, 14), borderTopWidth: EDGE, borderColor: p.ink }}>
        <ActionButton icon="save" label="Save" onPress={save} />
      </View>
    </KeyboardFill>
  );
}
