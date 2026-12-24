import { useEffect, useState } from 'react';
import { Alert, Keyboard, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { readDigits, showDay } from '../src/domain/dates.ts';
import { showMoney } from '../src/domain/money.ts';
import { MAX_QTY, addBatch, deleteBatch } from '../src/domain/shop.ts';
import { finalDays } from '../src/domain/walk.ts';
import { saved } from '../src/haptics.ts';
import { newId } from '../src/ids.ts';
import { go, once } from '../src/nav.ts';
import { markAdded, useShop } from '../src/store.ts';
import { DateEntry } from '../src/ui/DateEntry.tsx';
import {
  Empty,
  Field,
  GroupHead,
  IconButton,
  Label,
  Line,
  MainAction,
  QuietAction,
  Screen,
  Stepper,
} from '../src/ui/kit.tsx';
import { usePaint } from '../src/ui/theme.ts';
import { Glyph, Text, Word } from '../src/ui/type.tsx';
import { useToday } from '../src/useToday.ts';

/** Products offered before anything is typed, and the most matches listed. */
const SHOWN = 8;

export default function AddScreen() {
  const p = usePaint();
  const today = useToday();
  const track = useTrack();
  const { shop, settings, added } = useShop();
  const { product: asked } = useLocalSearchParams<{ product?: string }>();
  const [productId, setProductId] = useState<string | null>(asked ?? null);
  const [query, setQuery] = useState('');
  const [digits, setDigits] = useState('');
  const [qty, setQty] = useState(1);
  const [last, setLast] = useState<{ id: string; text: string } | null>(null);

  const live = shop.products.filter((x) => !x.retired);
  const product = live.find((x) => x.id === productId) ?? null;
  const section = product ? shop.sections.find((s) => s.id === product.sectionId) : undefined;

  const choose = (id: string): void => {
    Keyboard.dismiss();
    setProductId(id);
    setQuery('');
    // The count usually repeats from one delivery to the next.
    const before = shop.batches.filter((b) => b.productId === id).at(-1);
    setQty(before?.qty ?? 1);
  };
  // A product made a moment ago on the screen above is the one being logged.
  useEffect(() => {
    if (added?.kind !== 'product') return;
    choose(added.id);
    markAdded(null);
    // Runs when a product arrives, not when the shop changes.
  }, [added]);

  const q = query.trim().toLocaleLowerCase();
  // Most recently logged first, so a weekly delivery is a tap away.
  const recent = [...shop.batches].reverse().map((b) => b.productId);
  const rank = (id: string): number => {
    const i = recent.indexOf(id);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const matches = live
    .filter((x) => !q || x.name.toLocaleLowerCase().includes(q))
    .sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));

  const read = readDigits(digits, settings.order, today);
  const day = 'day' in read ? read.day : null;

  const save = (): void => {
    if (!day || day >= today) return write();
    Alert.alert(
      'This date has already passed',
      `${showDay(day, settings.order, `0000${today.slice(4)}`)}. Save it as a batch to pull, or go back and add the year.`,
      [
        { text: 'Go back', style: 'cancel' },
        { text: 'Save anyway', onPress: write },
      ],
    );
  };
  const write = (): void =>
    once(() => {
      if (!product || !day) return;
      const id = newId();
      const done = act((s) =>
        addBatch(s, {
          id,
          productId: product.id,
          date: day,
          qty,
          priceMinor: product.priceMinor,
          addedAt: Date.now(),
          addedDay: today,
        }),
      );
      if (!done) return;
      saved();
      track('feature_used', { feature: 'batch_added' });
      setLast({
        id,
        text: `${product.name} · ${showDay(day, settings.order, today)} · ${qty}`,
      });
      setProductId(null);
      setDigits('');
      setQty(1);
    });

  const undo = (): void =>
    once(() => {
      if (last && act((s) => deleteBatch(s, last.id))) setLast(null);
    });

  if (live.length === 0)
    return (
      <Screen>
        <Empty icon="tag" headline="No products yet" hint="Add the first product you date-check.">
          <MainAction
            label="New product"
            icon="add"
            onPress={() => go({ pathname: '/entry', params: { kind: 'product', pick: '1' } })}
          />
        </Empty>
      </Screen>
    );

  return (
    <Screen gap={16}>
      {last ? (
        <Label band={p.blue} style={{ paddingVertical: 4 }}>
          <View
            accessibilityLiveRegion="polite"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <Glyph name="ok" size={18} color={p.blue} />
            <Text style={{ color: p.ink, fontSize: 15, flex: 1 }} numberOfLines={2}>
              {`Saved: ${last.text}`}
            </Text>
            <IconButton icon="undo" label="Undo the batch just saved" onPress={undo} />
          </View>
        </Label>
      ) : null}

      {product ? (
        <Label style={{ paddingVertical: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Glyph name="tag" size={22} color={p.ink} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: p.ink, fontSize: 19, fontWeight: '700' }} numberOfLines={2}>
                {product.name}
              </Text>
              <Text style={{ color: p.faded, fontSize: 14 }} numberOfLines={2}>
                {[
                  section?.name ?? '',
                  `first markdown ${product.leadDays} d before, final ${finalDays(product.leadDays)} d`,
                  product.priceMinor === null
                    ? ''
                    : showMoney(product.priceMinor, settings.currency),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <IconButton
              icon="swap"
              label="Choose another product"
              onPress={() => setProductId(null)}
            />
          </View>
        </Label>
      ) : (
        <View style={{ gap: 10 }}>
          <Field
            label="Product"
            placeholder="Type a few letters"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoFocus={live.length > SHOWN}
            returnKeyType="done"
          />
          {matches.length > 0 ? (
            <Label style={{ paddingVertical: 2 }}>
              {matches.slice(0, SHOWN).map((x, i, all) => (
                <Line
                  key={x.id}
                  icon="tag"
                  title={x.name}
                  note={shop.sections.find((s) => s.id === x.sectionId)?.name}
                  onPress={() => choose(x.id)}
                  last={i === all.length - 1}
                />
              ))}
            </Label>
          ) : (
            <Text style={{ color: p.faded, fontSize: 15 }}>No product has that in its name.</Text>
          )}
          {matches.length > SHOWN ? (
            <Text style={{ color: p.faded, fontSize: 14 }}>
              {`${matches.length - SHOWN} more. Type to narrow.`}
            </Text>
          ) : null}
          <QuietAction
            label="New product"
            icon="add"
            onPress={() =>
              go({ pathname: '/entry', params: { kind: 'product', name: query.trim(), pick: '1' } })
            }
          />
        </View>
      )}

      {product ? (
        <>
          <View style={{ gap: 6 }}>
            <GroupHead>Date on the pack</GroupHead>
            <DateEntry digits={digits} onChange={setDigits} order={settings.order} today={today} />
          </View>
          <View style={{ gap: 6, alignItems: 'flex-start' }}>
            <GroupHead>Units on the shelf</GroupHead>
            <Stepper label="Units" value={qty} onChange={setQty} min={1} max={MAX_QTY} />
          </View>
          <MainAction
            label="Save batch"
            icon="save"
            onPress={save}
            disabled={!day}
            spoken={day ? `Save batch of ${qty}` : 'Save batch. Type the date first.'}
          />
          <Word size={14} color={p.faded} style={{ textAlign: 'center' }}>
            Stays here for the next one.
          </Word>
        </>
      ) : null}
    </Screen>
  );
}
