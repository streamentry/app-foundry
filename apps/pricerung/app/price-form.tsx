import { useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { ageText } from '../src/domain/age.ts';
import { MAX_NAME, removeQuote, saveQuote, supplierNames } from '../src/domain/book.ts';
import { supplierCount, unitCost } from '../src/domain/compare.ts';
import { currencyOf, formatMinor, money, parsePrice, unitMoney } from '../src/domain/money.ts';
import { PACK_HELP, describePack, packText, packTotal, parsePack, trimNumber, withUnit } from '../src/domain/pack.ts';
import { UNITS, unitsOf } from '../src/domain/units.ts';
import { saved, tick } from '../src/haptics.ts';
import { review } from '../src/review.ts';
import { refreshNudge } from '../src/services/nudges.ts';
import { getSnapshot, setBook, useBook } from '../src/store.ts';
import { notSaved } from '../src/ui/notSaved.ts';
import { ActionButton, EmptyState, Field, Heading, Note, Stamps } from '../src/ui/kit.tsx';
import { KeyboardFill } from '../src/ui/KeyboardFill.tsx';
import { EDGE, figure, sides, useInk } from '../src/ui/theme.ts';

const YIELDS = [100, 95, 90, 85, 80, 75, 70, 60, 50] as const;

export default function PriceForm() {
  const { itemId, quoteId } = useLocalSearchParams<{ itemId: string; quoteId?: string }>();
  const p = useInk();
  const inset = useSafeAreaInsets();
  const track = useTrack();
  const { book, currency: code } = useBook();
  const currency = currencyOf(code);
  const item = book.items.find((i) => i.id === itemId);
  const quote = item?.quotes.find((q) => q.id === quoteId);
  const [supplier, setSupplier] = useState(quote?.supplier ?? '');
  const [pack, setPack] = useState(quote ? packText(quote.pack) : '');
  const [price, setPrice] = useState(quote ? formatMinor(quote.priceMinor, currency.decimals) : '');
  const [yieldPct, setYield] = useState(quote?.yieldPct ?? 100);
  const [tried, setTried] = useState(false);
  const done = useRef(false);
  if (!item) return <EmptyState icon="empty" title="This item is gone" />;

  const read = parsePack(pack, item.dim);
  const minor = parsePrice(price, currency.decimals);
  const name = supplier.trim();
  const ready = read.ok && minor !== null && name !== '';
  const cost = read.ok && minor !== null ? unitCost({ priceMinor: minor, pack: read.pack, yieldPct }, item.basis) : null;
  const cheaper = cost === null ? 0 : item.quotes.filter((q) => q.id !== quoteId && unitCost(q, item.basis) < cost * (1 - 1e-9)).length;
  const others = item.quotes.filter((q) => q.id !== quoteId).length;
  const suppliers = supplierNames(book).filter((s) => s !== name).slice(0, 6);

  const save = (): void => {
    setTried(true);
    // The sheet is still closing: a second tap must not add the price twice.
    if (done.current || !read.ok || minor === null || !name) return;
    try {
      if (!setBook(saveQuote(getSnapshot().book, item.id, quote?.id ?? null, { supplier: name, priceMinor: minor, pack: read.pack, yieldPct }, randomUUID(), Date.now()))) { notSaved(); return; }
    } catch (e) {
      Alert.alert('Not saved', e instanceof Error ? e.message : 'Try again.');
      return;
    }
    done.current = true;
    saved();
    track('feature_used', { feature: 'price_saved' });
    const after = getSnapshot().book.items.find((i) => i.id === item.id);
    if (after && supplierCount(after) >= 2) review.completed();
    refreshNudge();
    router.back();
  };
  const remove = (): void => {
    if (!quote) return;
    Alert.alert(`Delete ${quote.supplier}'s price?`, 'Its earlier prices go too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { if (!setBook(removeQuote(getSnapshot().book, item.id, quote.id))) { notSaved(); return; } refreshNudge(); router.back(); } },
    ]);
  };

  return (
    <KeyboardFill>
      <Stack.Screen options={{ title: item.name }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, ...sides(inset), gap: 20 }}>
        <View style={{ gap: 8 }}>
          <Field label="Supplier" value={supplier} onChangeText={(v) => { setTried(false); setSupplier(v); }} autoCapitalize="words" maxLength={MAX_NAME} placeholder="Name"
            error={name || !tried ? null : 'Name the supplier.'} showError={tried} />
          {suppliers.length > 0 && !quote ? <Stamps name="Suppliers you use" value={null} onChange={setSupplier} choices={suppliers.map((s) => ({ value: s, label: s }))} /> : null}
        </View>
        <View style={{ gap: 8 }}>
          <Field label="Pack, as printed" value={pack} onChangeText={(v) => { setTried(false); setPack(v); }} autoCapitalize="none" keyboardType="numbers-and-punctuation" maxLength={40} big
            placeholder={item.dim === 'weight' ? '6/5 lb' : item.dim === 'volume' ? '4/1 gal' : '15 dozen'}
            note={read.ok ? `${describePack(read.pack)} = ${trimNumber(packTotal(read.pack, item.basis))} ${UNITS[item.basis].label} in the case` : null}
            error={read.ok || (pack === '' && !tried) ? null : PACK_HELP[read.error]} showError={tried} />
          <Stamps name="Unit" value={read.ok ? read.pack.unit : null} onChange={(u) => setPack(withUnit(pack, u))} choices={unitsOf(item.dim).map((u) => ({ value: u, label: UNITS[u].label, spoken: UNITS[u].spoken }))} />
        </View>
        <Field label={`Case price, ${currency.code}`} value={price} onChangeText={(v) => { setTried(false); setPrice(v); }} keyboardType="decimal-pad" big placeholder={currency.decimals ? '0.00' : '0'}
          error={minor === null && (price !== '' || tried) ? (currency.decimals ? 'Use a price like 74.80.' : 'Use a whole price, like 7480.') : null} showError={tried} />
        <View style={{ gap: 8 }}>
          <Text style={{ color: p.muted, fontSize: 14, fontWeight: '700' }}>Usable after trim</Text>
          <Stamps name="Usable after trim" value={yieldPct} onChange={setYield} choices={(YIELDS as readonly number[]).includes(yieldPct) ? YIELDS.map((y) => ({ value: y as number, label: `${y}%` })) : [yieldPct, ...YIELDS].map((y) => ({ value: y, label: `${y}%` }))} />
        </View>
        {quote && quote.history.length > 0 ? (
          <View style={{ gap: 8, borderTopWidth: EDGE, borderColor: p.ink, paddingTop: 14 }}>
            <Heading>Earlier prices</Heading>
            {quote.history.map((h) => (
              <View key={h.at} accessible style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 }}>
                <Text style={{ color: p.muted, fontSize: 16 }}>{ageText(h.at, Date.now())}, {describePack(h.pack)} at {money(currency, h.priceMinor)}</Text>
                <Text style={[{ color: p.ink, fontSize: 19 }, figure]}>{unitMoney(currency, unitCost(h, item.basis))}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {quote ? <ActionButton kind="plain" danger icon="delete" label="Delete price" onPress={remove} /> : null}
      </ScrollView>
      <View style={{ gap: 10, ...sides(inset), paddingTop: 10, paddingBottom: Math.max(inset.bottom, 14), borderTopWidth: EDGE, borderColor: p.ink, backgroundColor: p.ground }}>
        {cost !== null ? (
          <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 12 }}>
            <Text style={[{ color: p.ink, fontSize: 30 }, figure]}>{unitMoney(currency, cost)} per {UNITS[item.basis].label}</Text>
            {others > 0 ? <Note tone={cheaper === 0 ? 'best' : 'muted'}>{cheaper === 0 ? 'Lowest' : `${cheaper} cheaper`}</Note> : null}
          </View>
        ) : null}
        <ActionButton icon="save" label="Save" disabled={!ready && !tried && pack === '' && price === '' && name === ''} onPress={() => { tick(); save(); }} />
      </View>
    </KeyboardFill>
  );
}
