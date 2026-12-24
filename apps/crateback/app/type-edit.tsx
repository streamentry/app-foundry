import { useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { change } from '../src/act.ts';
import { fleet, saveType } from '../src/domain/ledger.ts';
import { LEDGER_MESSAGES } from '../src/domain/messages.ts';
import { amountText, decimalsOf, readAmount } from '../src/domain/money.ts';
import { MAX_NAME } from '../src/domain/types.ts';
import { crates } from '../src/domain/words.ts';
import { newId } from '../src/ids.ts';
import { useBook } from '../src/store.ts';
import { Block, PlainButton, StampButton, WriteLine } from '../src/ui/controls.tsx';
import { Missing } from '../src/ui/Missing.tsx';
import { ScrollSheet } from '../src/ui/Paper.tsx';

const MOST_OWNED_DIGITS = 7;

/** Empty is null (not counted); anything but digits is undefined. */
const readOwned = (text: string): number | null | undefined => {
  const typed = text.trim();
  if (typed === '') return null;
  return /^\d+$/.test(typed) ? Number(typed) : undefined;
};

export default function TypeEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { book, settings } = useBook();
  const { currency } = settings;
  const known = book.types.find((t) => t.id === id);
  const [name, setName] = useState(known?.name ?? '');
  const [value, setValue] = useState(amountText(known?.depositMinor ?? null, currency));
  const [owned, setOwned] = useState(known?.owned == null ? '' : String(known.owned));
  const done = useRef(false);
  if (id !== undefined && !known) return <Missing />;

  const depositMinor = readAmount(value, currency);
  const ownedCount = readOwned(owned);
  const ready = name.trim() !== '' && depositMinor !== undefined && ownedCount !== undefined;

  /** Saves what is on the page, so that retiring never throws an edit away. */
  const write = (retired: boolean): void => {
    if (done.current || depositMinor === undefined || ownedCount === undefined) return;
    const base = known ?? { id: newId(), createdAt: Date.now() };
    if (!change((b) => saveType(b, { ...base, name, depositMinor, owned: ownedCount, retired })))
      return;
    done.current = true;
    router.back();
  };
  const edited =
    known !== undefined &&
    (name.trim() !== known.name ||
      depositMinor !== known.depositMinor ||
      ownedCount !== known.owned);
  const retire = (): void => {
    if (!known) return;
    if (known.retired) return write(false);
    const out = fleet(book).find((r) => r.typeId === known.id)?.out ?? 0;
    const effect =
      out > 0
        ? `${crates(out)} still out can come back, but no more can go out.`
        : 'It leaves the door slip. Past stops keep it, and you can bring it back here.';
    Alert.alert(
      `Retire ${known.name}?`,
      edited ? `${effect} Your other changes on this page are saved too.` : effect,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Retire', style: 'destructive', onPress: () => write(true) },
      ],
    );
  };

  return (
    <ScrollSheet>
      <Stack.Screen options={{ title: known ? 'Edit crate type' : 'New crate type' }} />
      <WriteLine
        label="Name"
        placeholder="Milk crate"
        value={name}
        onChangeText={setName}
        maxLength={MAX_NAME}
        autoFocus={!known}
        autoCapitalize="sentences"
      />
      <Block
        head="Optional"
        note="The value is for reference on your own screen. Crateback charges nobody."
      >
        {currency === '' && value === '' ? (
          <View style={{ alignItems: 'flex-start' }}>
            <PlainButton
              label="Pick currency"
              icon="coins"
              spoken="Pick a currency to add a value"
              onPress={() => router.push('/currency')}
            />
          </View>
        ) : (
          <WriteLine
            label={currency === '' ? 'Value of one' : `Value of one, ${currency}`}
            placeholder={amountText(5 * 10 ** decimalsOf(currency), currency)}
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            maxLength={12}
            problem={
              depositMinor === undefined
                ? `Type a plain amount, such as ${amountText(5 * 10 ** decimalsOf(currency), currency)}.`
                : null
            }
          />
        )}
        <WriteLine
          label="How many you own"
          placeholder="200"
          value={owned}
          onChangeText={setOwned}
          keyboardType="number-pad"
          maxLength={MOST_OWNED_DIGITS}
          problem={ownedCount === undefined ? LEDGER_MESSAGES.bad_owned : null}
        />
      </Block>
      <StampButton
        label="Save type"
        icon="save"
        onPress={() => write(known?.retired ?? false)}
        disabled={!ready}
      />
      {known ? (
        <View style={{ alignItems: 'flex-start' }}>
          <PlainButton
            label={known.retired ? 'Bring back' : 'Retire'}
            icon={known.retired ? 'restore' : 'archive'}
            spoken={`${known.retired ? 'Bring back' : 'Retire'} ${known.name}`}
            onPress={retire}
            disabled={!ready}
          />
        </View>
      ) : null}
    </ScrollSheet>
  );
}
