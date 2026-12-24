import { useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { change } from '../src/act.ts';
import {
  bump,
  EMPTY_SLIP,
  lastDrop,
  lineOf,
  moved,
  sameAsLast,
  setCount,
  slipRows,
  toStop,
  type Way,
} from '../src/domain/door.ts';
import { dayOf } from '../src/domain/days.ts';
import { addStop, checkStop } from '../src/domain/ledger.ts';
import { MAX_NOTE, type StopInput } from '../src/domain/types.ts';
import { count, crates } from '../src/domain/words.ts';
import { thud, tick } from '../src/haptics.ts';
import { newId } from '../src/ids.ts';
import { review } from '../src/review.ts';
import { dropSlip, updateSlip, useSlip } from '../src/slips.ts';
import { markBooked, useBook } from '../src/store.ts';
import { Blank } from '../src/ui/Blank.tsx';
import { IconButton, PlainButton, StampButton, WriteLine } from '../src/ui/controls.tsx';
import { DayField } from '../src/ui/DayField.tsx';
import { Missing } from '../src/ui/Missing.tsx';
import { WAYS } from '../src/ui/Moves.tsx';
import { NumberPad } from '../src/ui/NumberPad.tsx';
import { HEADER, Perforation, Rule, ScrollSheet, Sheet } from '../src/ui/Paper.tsx';
import { Mark, Say } from '../src/ui/Say.tsx';
import { SlipRow } from '../src/ui/SlipRow.tsx';
import { useMargins } from '../src/ui/theme.ts';
import { useToday } from '../src/useToday.ts';

/** Time for the keyboard to open before the note is scrolled to. */
const KEYBOARD_MS = 300;

export default function DoorSlip() {
  const { id = '', from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const { book } = useBook();
  const today = useToday();
  const track = useTrack();
  const margins = useMargins();
  const { top, bottom } = useSafeAreaInsets();
  const slip = useSlip(id);
  const update = (next: Parameters<typeof updateSlip>[1]): void => updateSlip(id, next);
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [pad, setPad] = useState<{ typeId: string; way: Way } | null>(null);
  const [noting, setNoting] = useState(false);
  const done = useRef(false);

  const customer = book.customers.find((c) => c.id === id);
  if (!customer) return <Missing />;
  const rows = slipRows(book, id, slip);
  const title = <Stack.Screen options={{ title: customer.name }} />;
  if (rows.length === 0) {
    return (
      <ScrollSheet>
        {title}
        <Blank
          icon="box"
          line="No crate types yet"
          hint="Name what goes out: milk crate, bread tray, keg."
        >
          <StampButton
            label="Add crate type"
            icon="add"
            onPress={() => router.push('/type-edit')}
          />
        </Blank>
      </ScrollSheet>
    );
  }

  const write = (stop: StopInput): void => {
    if (done.current || !change((b) => addStop(b, stop, dayOf(new Date())))) return;
    done.current = true;
    dropSlip(id);
    thud();
    markBooked(stop.stopId);
    review.completed();
    track('feature_used', { feature: 'stop_booked' });
    AccessibilityInfo.announceForAccessibility('Stop booked');
    // The customer's page is either right behind this slip or takes its place.
    if (from === 'customer' && router.canGoBack()) router.back();
    else router.replace({ pathname: '/customer', params: { id } });
  };
  const bookStop = (): void => {
    // Asked now, not taken from the page: the page looks at the clock once a minute.
    const now = new Date();
    const stop = toStop(slip, {
      stopId: newId(),
      customerId: id,
      today: dayOf(now),
      at: now.getTime(),
      newId,
    });
    const over = checkStop(book, stop);
    if (over.length === 0) return write(stop);
    const lines = over.map((o) => {
      const name = book.types.find((t) => t.id === o.typeId)?.name ?? 'Crates';
      return `${name}: the book says ${count(o.held)}, this makes it ${count(o.after)}.`;
    });
    Alert.alert(
      'More back than went out',
      `${lines.join('\n')}\nThe book may be behind. Book it if the count is right.`,
      [
        { text: 'Check count', style: 'cancel' },
        { text: 'Book anyway', onPress: () => write(stop) },
      ],
    );
  };

  const any = moved(slip) > 0;
  const drop = lastDrop(book, id);
  const dropped = drop === null ? 0 : Object.values(drop).reduce((a, n) => a + n, 0);
  const padType = pad === null ? undefined : book.types.find((t) => t.id === pad.typeId);
  return (
    <Sheet>
      <Stack.Screen
        options={{
          title: customer.name,
          headerRight: () => (
            <IconButton
              icon="person"
              label={`Open ${customer.name}`}
              onPress={() =>
                from === 'customer' && router.canGoBack()
                  ? router.back()
                  : router.push({ pathname: '/customer', params: { id } })
              }
            />
          ),
        }}
      />
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={top + HEADER}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={page}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ ...margins, paddingBottom: 24 }}
        >
          {customer.note === '' ? null : (
            <View
              accessible
              accessibilityLabel={`Door note: ${customer.note}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}
            >
              <Mark name="door" size={18} tone="faint" />
              <Say style={{ flex: 1 }}>{customer.note}</Say>
            </View>
          )}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              columnGap: 8,
            }}
          >
            <DayField
              day={slip.day}
              today={today}
              onPick={(day) => update((s) => ({ ...s, day }))}
            />
            {any ? (
              <PlainButton
                label="Clear"
                icon="clearEntry"
                onPress={() => update(() => EMPTY_SLIP)}
              />
            ) : null}
          </View>
          {drop === null ? null : (
            <View style={{ alignItems: 'flex-start', paddingBottom: 10 }}>
              <PlainButton
                label="Same as last"
                icon="outbound"
                spoken={`Set Out to the last delivery, ${crates(dropped)}`}
                onPress={() => {
                  tick();
                  update((s) => sameAsLast(s, drop));
                }}
              />
            </View>
          )}
          {customer.retired ? (
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 }}
            >
              <Mark name="info" size={16} tone="faint" />
              <Say kind="small" tone="faint" style={{ flex: 1 }}>
                Retired customer: returns only.
              </Say>
            </View>
          ) : null}
          <Rule />
          {rows.map((row, i) => (
            <View key={row.type.id}>
              {i > 0 ? <Perforation /> : null}
              <SlipRow
                row={row}
                line={lineOf(slip, row.type.id)}
                onBump={(way, by) => {
                  tick();
                  update((s) => bump(s, row.type.id, way, by));
                }}
                onPad={(way) => setPad({ typeId: row.type.id, way })}
              />
            </View>
          ))}
          <Rule />
          <View
            style={{
              paddingTop: 12,
              alignItems: noting || slip.note !== '' ? 'stretch' : 'flex-start',
            }}
          >
            {noting || slip.note !== '' ? (
              <WriteLine
                label="Note"
                value={slip.note}
                maxLength={MAX_NOTE}
                autoFocus={noting && slip.note === ''}
                returnKeyType="done"
                onFocus={() => {
                  setTimeout(() => page.current?.scrollToEnd({ animated: true }), KEYBOARD_MS);
                }}
                onChangeText={(note) => {
                  setNoting(true);
                  update((s) => ({ ...s, note }));
                }}
              />
            ) : (
              <PlainButton label="Add note" icon="note" onPress={() => setNoting(true)} />
            )}
          </View>
        </ScrollView>
        <Perforation />
        <View style={{ ...margins, paddingTop: 10, paddingBottom: bottom + 10 }}>
          <StampButton label="Book stop" icon="save" onPress={bookStop} disabled={!any} />
        </View>
      </KeyboardAvoidingView>
      {pad !== null && padType !== undefined ? (
        <NumberPad
          key={`${pad.typeId}-${pad.way}`}
          title={`${padType.name}, ${WAYS[pad.way].word.toLowerCase()}`}
          start={lineOf(slip, pad.typeId)[pad.way]}
          onClose={() => setPad(null)}
          onSet={(value) => {
            const closed = pad.way === 'out' && !rows.find((x) => x.type.id === pad.typeId)?.canOut;
            // Out on something retired can only come down.
            update((s) =>
              setCount(
                s,
                pad.typeId,
                pad.way,
                closed ? Math.min(value, lineOf(s, pad.typeId).out) : value,
              ),
            );
            setPad(null);
          }}
        />
      ) : null}
    </Sheet>
  );
}
