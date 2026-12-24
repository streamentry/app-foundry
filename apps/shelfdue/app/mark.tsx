import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { dayOf, daysBetween, showDay } from '../src/domain/dates.ts';
import { showMoney } from '../src/domain/money.ts';
import { PCT_CHOICES } from '../src/domain/settings.ts';
import { actionsOf, addAction, standing } from '../src/domain/shop.ts';
import { stageOn } from '../src/domain/walk.ts';
import { saved } from '../src/haptics.ts';
import { newId } from '../src/ids.ts';
import { back, once } from '../src/nav.ts';
import { review } from '../src/review.ts';
import { askAboutNotes } from '../src/services/nudges.ts';
import { useShop } from '../src/store.ts';
import {
  Choices,
  Empty,
  GroupHead,
  Label,
  MainAction,
  Screen,
  Stepper,
  Sticker,
} from '../src/ui/kit.tsx';
import { usePaint } from '../src/ui/theme.ts';
import { Glyph, Text, Word } from '../src/ui/type.tsx';
import { useToday } from '../src/useToday.ts';

/** One form for the two entries that need a count: a markdown (units left on the shelf) and a pull (units taken off). */
export default function MarkScreen() {
  const p = usePaint();
  const today = useToday();
  const track = useTrack();
  const navigation = useNavigation();
  const { shop, settings } = useShop();
  const { id = '', kind = 'markdown' } = useLocalSearchParams<{ id?: string; kind?: string }>();
  const pulling = kind === 'pull';
  const batch = shop.batches.find((b) => b.id === id);
  const product = batch && shop.products.find((x) => x.id === batch.productId);
  const st = batch ? standing(batch, actionsOf(shop, batch.id)) : null;

  const stage =
    batch && product ? stageOn(daysBetween(today, batch.date), product.leadDays) : 'fine';
  const step = stage === 'final' || stage === 'pull' ? 'final' : 'first';
  const offered = step === 'final' ? settings.finalPct : settings.firstPct;
  // A markdown only goes deeper; the same per cent again is Keep price.
  const choices = [...new Set([...PCT_CHOICES, offered])]
    .filter((c) => c > (st?.pct ?? 0))
    .sort((a, b) => a - b);
  const [pct, setPct] = useState(choices.includes(offered) ? offered : (choices[0] ?? 0));
  const [count, setCount] = useState(st?.left ?? 1);

  useEffect(() => {
    navigation.setOptions({ title: pulling ? 'Pull' : 'Mark down' });
  }, [navigation, pulling]);

  if (!batch || !product || !st || st.closed)
    return (
      <Screen>
        <Empty icon="calendar" headline="Nothing to enter" hint="This batch is closed or gone." />
      </Screen>
    );

  if (!pulling && choices.length === 0)
    return (
      <Screen>
        <Empty
          icon="tag"
          headline={`Already ${st.pct}% off`}
          hint="There is no deeper cut to choose. Keep the price, or pull the batch."
        />
      </Screen>
    );

  const price = batch.priceMinor;
  const money = (minor: number): string => showMoney(minor, settings.currency);
  const value =
    price === null
      ? null
      : pulling
        ? count * price
        : Math.round((count * price * Math.max(0, pct - st.pct)) / 100);

  const save = (): void => {
    const rest = st.left - count;
    if (!pulling || rest === 0) return write();
    // Pulling closes the batch: say what happens to the units that stay.
    Alert.alert(
      `Pull ${count} and close the batch?`,
      `The other ${rest} count as sold. If they are still on the shelf, add them as a new batch so their date stays on the walk.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Pull ${count}`, style: 'destructive', onPress: write },
      ],
    );
  };
  const write = (): void =>
    once(() => {
      const done = act((s) =>
        addAction(s, {
          id: newId(),
          batchId: batch.id,
          kind: pulling ? 'pull' : 'markdown',
          day: dayOf(Date.now()),
          at: Date.now(),
          left: count,
          pct: pulling ? 0 : pct,
          step: pulling ? null : step,
        }),
      );
      if (!done) return;
      saved();
      track('feature_used', { feature: pulling ? 'batch_closed' : 'markdown_logged' });
      if (!pulling) return back();
      review.completed();
      askAboutNotes();
      // Past the batch, which is now closed, to the walk or shelf it was opened from.
      if (router.canDismiss()) router.dismiss(2);
      else back();
    });

  return (
    <Screen gap={18}>
      <Label band={pulling ? p.pull : p.mark} style={{ paddingVertical: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: p.ink, fontSize: 19, fontWeight: '700' }} numberOfLines={2}>
              {product.name}
            </Text>
            <Text style={{ color: p.faded, fontSize: 15 }}>
              {`${showDay(batch.date, settings.order, today)} · ${st.left} left at the last count`}
            </Text>
          </View>
          {pulling ? (
            <Glyph name="refuse" size={30} color={p.pull} />
          ) : (
            <Sticker pct={pct} size={58} />
          )}
        </View>
      </Label>

      {pulling ? null : (
        <View style={{ gap: 8 }}>
          <GroupHead>Per cent off</GroupHead>
          <Choices
            name="Per cent off"
            choices={choices.map((c) => ({ value: c, label: `${c}%`, spoken: `${c} per cent` }))}
            value={pct}
            onChange={setPct}
          />
        </View>
      )}

      <View style={{ gap: 8, alignItems: 'flex-start' }}>
        <GroupHead>{pulling ? 'Units taken off' : 'Units on the shelf now'}</GroupHead>
        <Stepper
          label={pulling ? 'Units taken off' : 'Units on the shelf now'}
          value={count}
          onChange={setCount}
          min={1}
          max={st.left}
        />
        <Text style={{ color: p.faded, fontSize: 14 }}>
          {pulling
            ? 'Count what comes off. This closes the batch.'
            : 'Count them. The rest counts as sold at the earlier price.'}
        </Text>
      </View>

      {value !== null ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Word size={22} color={pulling ? p.pull : p.mark}>
            {pulling ? money(value) : `up to ${money(value)}`}
          </Word>
          <Text style={{ color: p.faded, fontSize: 15 }}>
            {pulling ? 'written off' : 'off, if all of them sell'}
          </Text>
        </View>
      ) : null}

      <MainAction
        label={pulling ? `Pull ${count}` : `Mark ${pct}% off`}
        icon={pulling ? 'refuse' : 'tag'}
        tone={pulling ? 'pull' : 'sticker'}
        onPress={save}
        spoken={
          pulling ? `Pull ${count} and close the batch` : `Mark ${pct} per cent off, ${count} left`
        }
      />
    </Screen>
  );
}
