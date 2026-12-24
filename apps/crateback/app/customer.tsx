import { useCallback, useEffect, useMemo } from 'react';
import { AccessibilityInfo, Alert, Share, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { change } from '../src/act.ts';
import { daysBetween } from '../src/domain/days.ts';
import {
  heldValue,
  holding,
  oldestOutDay,
  saveCustomer,
  stopsOf,
  voidStop,
} from '../src/domain/ledger.ts';
import { stopText } from '../src/domain/statement.ts';
import { showAmount } from '../src/domain/money.ts';
import type { Stop } from '../src/domain/types.ts';
import { crates, dayCount, plainDay } from '../src/domain/words.ts';
import { askOnce } from '../src/services/reminders.ts';
import { markBooked, useBook } from '../src/store.ts';
import { IconButton, PlainButton, StampButton } from '../src/ui/controls.tsx';
import { DocketLine } from '../src/ui/DocketLine.tsx';
import { Missing } from '../src/ui/Missing.tsx';
import { Perforation, Rule, Sheet } from '../src/ui/Paper.tsx';
import { Mark, Say } from '../src/ui/Say.tsx';
import { StackTally } from '../src/ui/Stack.tsx';
import { useMargins, usePalette } from '../src/ui/theme.ts';
import { WaitChip } from '../src/ui/WaitChip.tsx';
import { useToday } from '../src/useToday.ts';

/** Long enough for the slip to close first. */
const ASK_AFTER_MS = 900;

export default function CustomerPage() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { book, settings, justBooked } = useBook();
  const p = usePalette();
  const margins = useMargins();
  const { bottom } = useSafeAreaInsets();
  const today = useToday();
  const track = useTrack();

  const customer = book.customers.find((c) => c.id === id);
  const stops = useMemo(() => stopsOf(book, id), [book, id]);
  const names = useMemo(() => new Map(book.types.map((t) => [t.id, t.name])), [book.types]);
  const nameOf = useCallback((typeId: string) => names.get(typeId) ?? 'Crates', [names]);
  const fresh = stops.find((s) => s.stopId === justBooked && s.voidedAt === null);
  const isFresh = fresh !== undefined;

  useEffect(() => {
    if (!isFresh) return;
    const timer = setTimeout(askOnce, ASK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [isFresh]);
  // Undo belongs to the page the stop was booked on; once left, the docket line's own void is the way.
  useEffect(() => () => markBooked(null), []);

  const strike = useCallback(
    (stopId: string): void => {
      if (!change((b) => voidStop(b, stopId, Date.now()))) return;
      markBooked(null);
      track('feature_used', { feature: 'stop_voided' });
      AccessibilityInfo.announceForAccessibility('Stop voided');
    },
    [track],
  );
  const askVoid = useCallback(
    (stop: Stop): void =>
      Alert.alert(
        'Void this stop?',
        `${plainDay(stop.day)} stays in the docket, struck through, and no longer counts.`,
        [
          { text: 'Keep it', style: 'cancel' },
          { text: 'Void stop', style: 'destructive', onPress: () => strike(stop.stopId) },
        ],
      ),
    [strike],
  );

  const customerName = customer?.name ?? '';
  const send = useCallback(
    (stop: Stop): void => {
      const text = stopText(book, stop, { business: settings.business, customer: customerName });
      Share.share({ message: text }).then(
        (r) => {
          if (r.action === Share.sharedAction) track('feature_used', { feature: 'slip_shared' });
        },
        () => Alert.alert('Not shared', 'The share sheet did not open. Try again.'),
      );
    },
    [book, settings.business, customerName, track],
  );

  if (!customer) return <Missing />;
  const held = holding(book, id);
  const types = [...book.types]
    .filter((t) => (held[t.id] ?? 0) !== 0)
    .sort((a, b) => a.createdAt - b.createdAt);
  const oldest = types
    .map((t) => oldestOutDay(book, id, t.id))
    .filter((d) => d !== null)
    .sort()[0];
  const age = oldest === undefined ? null : Math.max(0, daysBetween(oldest, today));
  const value = heldValue(book, id);

  const retire = (): void => {
    const apply = (): void => {
      change((b) => saveCustomer(b, { ...customer, retired: !customer.retired }));
    };
    if (customer.retired) return apply();
    Alert.alert(
      `Retire ${customer.name}?`,
      types.length > 0
        ? 'Their count is not square, so they stay on the round until it is. Nothing more can go out to them.'
        : 'They leave the round. Their docket is kept, and you can bring them back from Settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Retire', style: 'destructive', onPress: apply },
      ],
    );
  };

  const header = (
    <View>
      <View style={{ ...margins, paddingTop: 4, paddingBottom: 16, gap: 14 }}>
        <Say kind="title">{customer.name}</Say>
        {customer.note === '' ? null : <Say tone="faint">{customer.note}</Say>}
        {types.length === 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Mark name="done" size={22} tone="back" />
            <Say kind="name">Square. Holds nothing.</Say>
          </View>
        ) : (
          <View
            accessible
            accessibilityLabel={`Holds ${types.map((t) => `${t.name} ${held[t.id] ?? 0}`).join(', ')}`}
            style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 12 }}
          >
            {types.map((t) => (
              <StackTally key={t.id} name={t.name} held={held[t.id] ?? 0} />
            ))}
          </View>
        )}
        {age === null || oldest === undefined ? null : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {age >= settings.overdueDays ? <WaitChip days={age} /> : null}
            <Say tone="faint">
              Oldest out since {plainDay(oldest)}
              {age >= settings.overdueDays ? '' : `, ${dayCount(age)}`}
            </Say>
          </View>
        )}
        {value.minor > 0 ? (
          <Say tone="faint">
            Reference value {showAmount(value.minor, settings.currency)}
            {value.unpriced > 0 ? `, ${crates(value.unpriced)} without a value` : ''}
          </Say>
        ) : null}
        <StampButton
          label="New stop"
          icon="truck"
          onPress={() => router.push({ pathname: '/slip', params: { id, from: 'customer' } })}
        />
      </View>
      {fresh === undefined ? null : (
        <View
          style={{
            ...margins,
            paddingVertical: 8,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
            backgroundColor: p.stub,
          }}
        >
          <Mark name="done" size={20} tone="back" />
          <Say style={{ flex: 1, fontWeight: '600' }}>Stop booked</Say>
          <PlainButton
            label="Share slip"
            icon="share"
            spoken="Share the slip of the stop just booked"
            onPress={() => send(fresh)}
          />
          <PlainButton
            label="Undo"
            icon="undo"
            spoken="Undo the stop just booked"
            onPress={() => strike(fresh.stopId)}
          />
        </View>
      )}
      <Rule />
      <View style={{ ...margins, paddingTop: 16, paddingBottom: 6 }}>
        <Say kind="head" tone="faint" accessibilityRole="header">
          Docket
        </Say>
      </View>
      {stops.length === 0 ? (
        <Say tone="faint" style={{ ...margins, paddingVertical: 8 }}>
          No stops yet.
        </Say>
      ) : null}
    </View>
  );

  return (
    <Sheet>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon="share"
                label="Share statement"
                onPress={() => router.push({ pathname: '/statement', params: { id } })}
              />
              <IconButton
                icon="edit"
                label="Edit customer"
                onPress={() => router.push({ pathname: '/customer-edit', params: { id } })}
              />
            </View>
          ),
        }}
      />
      <FlashList
        data={stops}
        keyExtractor={(s) => s.stopId}
        renderItem={({ item }) => (
          <DocketLine stop={item} nameOf={nameOf} onVoid={askVoid} onShare={send} />
        )}
        ItemSeparatorComponent={Perforation}
        ListHeaderComponent={header}
        ListFooterComponent={
          <View
            style={{
              ...margins,
              paddingTop: 24,
              paddingBottom: bottom + 24,
              alignItems: 'flex-start',
            }}
          >
            <PlainButton
              label={customer.retired ? 'Bring back' : 'Retire'}
              icon={customer.retired ? 'restore' : 'archive'}
              spoken={`${customer.retired ? 'Bring back' : 'Retire'} ${customer.name}`}
              onPress={retire}
            />
          </View>
        }
      />
    </Sheet>
  );
}
