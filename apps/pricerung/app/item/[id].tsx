import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { answerFlips, bestBy, rank, servingCost, supplierCount, type Basis } from '../../src/domain/compare.ts';
import { removeItem, setNeed } from '../../src/domain/book.ts';
import { currencyOf, money, unitMoney } from '../../src/domain/money.ts';
import { amountError, parseAmount, trimNumber } from '../../src/domain/pack.ts';
import { UNITS } from '../../src/domain/units.ts';
import { refreshNudge, requestNudgePermission } from '../../src/services/nudges.ts';
import { getSnapshot, setBook, setSettings, useBook } from '../../src/store.ts';
import { notSaved } from '../../src/ui/notSaved.ts';
import { ActionButton, EmptyState, Field, IconButton, LabelCard, Note, Stamps } from '../../src/ui/kit.tsx';
import { KeyboardFill } from '../../src/ui/KeyboardFill.tsx';
import { Ladder } from '../../src/ui/Ladder.tsx';
import { EDGE, figure, sides, useInk } from '../../src/ui/theme.ts';

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { book, currency: code, settings } = useBook();
  const item = book.items.find((i) => i.id === id);
  const [by, setBy] = useState<Basis>('unit');
  // Typed text belongs to one unit; after the item changes unit, the converted amount is shown instead.
  const [typed, setTyped] = useState<{ text: string; basis: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  if (deleting) return null;
  if (!item) return <EmptyState icon="empty" title="This item is gone"><ActionButton icon="list" label="All items" onPress={() => router.dismissAll()} /></EmptyState>;

  const currency = currencyOf(code);
  const unit = UNITS[item.basis];
  const mode: Basis = item.need === null ? 'unit' : by;
  const rungs = rank(item, mode);
  const flips = answerFlips(item);
  const forNeed = bestBy(item, 'need');
  const top = rungs[0];
  const needText = typed?.basis === item.basis ? typed.text : item.need === null ? '' : trimNumber(item.need);
  // Only typed text is judged: a converted amount such as 453.592 g is exact, not a thousand.
  const badNeed = typed?.basis === item.basis ? amountError(needText, item.basis) : null;

  const changeNeed = (text: string): void => {
    setTyped({ text, basis: item.basis });
    const next = parseAmount(text, item.basis);
    // Text that is not a clear number means no need: keeping the last valid prefix would turn "1,000" into 1.
    if (next !== item.need && !setBook(setNeed(getSnapshot().book, item.id, next))) notSaved();
  };
  const confirmDelete = (): void => Alert.alert(`Delete ${item.name}?`, `This removes the item and its ${item.quotes.length} ${item.quotes.length === 1 ? 'price' : 'prices'}.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { setDeleting(true); if (!setBook(removeItem(getSnapshot().book, item.id))) { setDeleting(false); notSaved(); return; } router.back(); refreshNudge(); } },
  ]);
  const answerNudge = async (yes: boolean): Promise<void> => {
    const on = yes && (await requestNudgePermission());
    if (yes && !on) Alert.alert('Notifications are off', 'You can turn price checks on later in Settings.');
    const s = getSnapshot().settings;
    setSettings({ ...s, nudgeAsked: true, nudges: { ...s.nudges, stale: on, close: on } });
    refreshNudge();
  };
  const openPrice = (quoteId?: string): void => router.push({ pathname: '/price-form', params: quoteId ? { itemId: item.id, quoteId } : { itemId: item.id } });

  const needField = (
    <Field label="Needed this order" value={needText} onChangeText={changeNeed} keyboardType="decimal-pad" placeholder="Optional" suffix={unit.label}
      showError={badNeed === 'separator'} error={badNeed === 'separator' ? 'Write 1000 without a comma or point.' : badNeed ? 'Use a number, like 12.' : null} />
  );

  return (
    <KeyboardFill>
      <Stack.Screen options={{ title: item.name, headerRight: () => (
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="edit" label="Edit item" onPress={() => router.push({ pathname: '/item-form', params: { id: item.id } })} />
          <IconButton icon="delete" label="Delete item" onPress={confirmDelete} />
        </View>) }} />
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 16, ...sides(inset), gap: 18 }}>
        {top ? (
          <>
            {item.need !== null ? <Stamps name="Compare by" value={mode} onChange={setBy} choices={[{ value: 'unit', label: `Per ${unit.label}`, spoken: `Per ${unit.spoken}` }, { value: 'need', label: `For ${trimNumber(item.need)} ${unit.label}`, spoken: `Whole cases for ${trimNumber(item.need)} ${unit.spoken}` }]} /> : <Text style={[{ color: p.muted, fontSize: 20 }, figure]}>Per usable {unit.label}</Text>}
            {flips && forNeed ? (
              <LabelCard tone="high" style={{ gap: 4 }}>
                <Note tone="high">{`Cheapest per ${unit.label} costs more here`}</Note>
                <Text style={{ color: p.ink, fontSize: 16 }}>{`For ${trimNumber(item.need!)} ${unit.label}, buy ${forNeed.cases} from ${forNeed.quote.supplier}: ${money(currency, forNeed.value)}.`}</Text>
              </LabelCard>
            ) : null}
            <Ladder rungs={rungs} by={mode} currency={currency} unitLabel={unit.spoken} staleDays={settings.staleDays} now={Date.now()} onOpen={openPrice} />
            {item.serving && mode === 'unit' ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: EDGE, borderColor: p.ink, paddingTop: 10 }}>
                <Text style={{ color: p.ink, fontSize: 17, fontWeight: '600' }}>{`${trimNumber(item.serving.size)} ${UNITS[item.serving.unit].label} serving`}</Text>
                <Text style={[{ color: p.ink, fontSize: 25 }, figure]}>{unitMoney(currency, servingCost(top.quote, item.serving))}</Text>
              </View>
            ) : null}
            {needField}
            {!settings.nudgeAsked && supplierCount(item) >= 2 ? (
              <LabelCard style={{ gap: 12 }}>
                <Text style={{ color: p.ink, fontSize: 17, fontWeight: '700' }}>Get price checks?</Text>
                <Text style={{ color: p.muted, fontSize: 15 }}>When a winning price is old, or two suppliers nearly tie.</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  <ActionButton kind="plain" icon="bell" label="Turn on" onPress={() => void answerNudge(true)} />
                  <ActionButton kind="plain" icon="close" label="Not now" onPress={() => void answerNudge(false)} />
                </View>
              </LabelCard>
            ) : null}
          </>
        ) : (
          <>
            <EmptyState icon="tag" title="Add the first case price" />
            {item.need !== null || typed !== null ? needField : null}
          </>
        )}
      </ScrollView>
      <View style={{ ...sides(inset), paddingTop: 10, paddingBottom: Math.max(inset.bottom, 14), borderTopWidth: EDGE, borderColor: p.ink }}>
        <ActionButton icon="add" label="Add price" onPress={() => openPrice()} />
      </View>
    </KeyboardFill>
  );
}
