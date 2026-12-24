import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { act } from '../src/act.ts';
import { digitsOf, readDigits } from '../src/domain/dates.ts';
import { priceText, readPrice } from '../src/domain/money.ts';
import { MAX_QTY, actionsOf, editBatch } from '../src/domain/shop.ts';
import { saved } from '../src/haptics.ts';
import { back, once } from '../src/nav.ts';
import { useShop } from '../src/store.ts';
import { DateEntry } from '../src/ui/DateEntry.tsx';
import { Empty, Field, GroupHead, MainAction, Screen, Stepper } from '../src/ui/kit.tsx';
import { usePaint } from '../src/ui/theme.ts';
import { Text } from '../src/ui/type.tsx';
import { useToday } from '../src/useToday.ts';

/** Corrects what was typed when the batch was logged: the date, the count it started with, the unit price. */
export default function FixScreen() {
  const p = usePaint();
  const today = useToday();
  const { shop, settings } = useShop();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const batch = shop.batches.find((b) => b.id === id);
  const { decimals, symbol } = settings.currency;
  const [digits, setDigits] = useState(batch ? digitsOf(batch.date, settings.order, today) : '');
  const [qty, setQty] = useState(batch?.qty ?? 1);
  const [price, setPrice] = useState(priceText(batch?.priceMinor ?? null, decimals));

  if (!batch)
    return (
      <Screen>
        <Empty icon="calendar" headline="This batch is gone" hint="It was deleted." />
      </Screen>
    );

  const counted = actionsOf(shop, batch.id).reduce((max, a) => Math.max(max, a.left), 0);
  const read = readDigits(digits, settings.order, today);
  const day = 'day' in read ? read.day : null;
  const priceMinor = readPrice(price, decimals);

  const save = (): void =>
    once(() => {
      if (!day || priceMinor === undefined) return;
      if (act((s) => editBatch(s, batch.id, { date: day, qty, priceMinor }))) {
        saved();
        back();
      }
    });

  return (
    <Screen gap={16}>
      <View style={{ gap: 6 }}>
        <GroupHead>Date on the pack</GroupHead>
        <DateEntry digits={digits} onChange={setDigits} order={settings.order} today={today} />
      </View>
      <View style={{ gap: 6, alignItems: 'flex-start' }}>
        <GroupHead>Units it started with</GroupHead>
        <Stepper
          label="Units it started with"
          value={qty}
          onChange={setQty}
          min={Math.max(1, counted)}
          max={MAX_QTY}
        />
        {counted > 0 ? (
          <Text style={{ color: p.faded, fontSize: 14 }}>
            {`Not fewer than ${counted}, which were counted later.`}
          </Text>
        ) : null}
      </View>
      <Field
        label={symbol ? `Unit price (${symbol})` : 'Unit price'}
        placeholder="None"
        value={price}
        onChangeText={setPrice}
        keyboardType={decimals === 2 ? 'decimal-pad' : 'number-pad'}
        hint={
          priceMinor === undefined
            ? decimals === 2
              ? 'Type an amount such as 1.20, or leave it empty.'
              : 'Type a whole amount such as 120, or leave it empty.'
            : undefined
        }
      />
      <MainAction
        label="Save"
        icon="save"
        onPress={save}
        disabled={!day || priceMinor === undefined}
      />
    </Screen>
  );
}
