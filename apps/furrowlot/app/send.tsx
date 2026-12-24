import { useEffect, useState } from 'react';
import { Alert, ScrollView, View, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { addDispatch, removeDispatch, saveDispatch } from '../src/domain/farm.ts';
import { pressKey } from '../src/domain/keypad.ts';
import { lotLabel, lotOf } from '../src/domain/lots.ts';
import type { Dispatch } from '../src/domain/types.ts';
import { formatWeight, parseWeight, weightText } from '../src/domain/weight.ts';
import { saved } from '../src/haptics.ts';
import { newId } from '../src/ids.ts';
import { back, go } from '../src/nav.ts';
import { review } from '../src/review.ts';
import { askAboutNotes } from '../src/askAboutNotes.ts';
import { getSnapshot, useFarm } from '../src/store.ts';
import { Keypad } from '../src/ui/Keypad.tsx';
import { ColumnHead, Empty, IconButton, MainAction, QuietAction, TagRow } from '../src/ui/kit.tsx';
import { CORNER, sides, usePaint } from '../src/ui/theme.ts';
import { Stamp, Text } from '../src/ui/type.tsx';
import { useToday } from '../src/useToday.ts';
import { KINDS } from '../src/words.ts';

/** Part of a lot goes somewhere: a market, a box scheme, a kitchen, a neighbour or the compost heap. */
export default function SendScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const track = useTrack();
  const today = useToday();
  const {
    crop: cropId = '',
    day = '',
    id,
  } = useLocalSearchParams<{ crop?: string; day?: string; id?: string }>();
  const { farm, settings } = useFarm();
  const unit = settings.weight;
  const lot = lotOf(farm, cropId, day);
  const crop = farm.crops.find((c) => c.id === cropId);
  const editing = id ? farm.dispatches.find((d) => d.id === id) : undefined;
  /** What this entry may take: what is left, plus what it already holds when it is being corrected. */
  const roomG = (lot?.leftG ?? 0) + (editing?.grams ?? 0);

  const lastUsed = new Map<string, number>();
  for (const d of farm.dispatches)
    lastUsed.set(d.outletId, Math.max(lastUsed.get(d.outletId) ?? 0, d.at));
  const outlets = farm.outlets
    .filter((o) => !o.retired || o.id === editing?.outletId)
    .map((o, order) => ({ o, order }))
    .sort((a, b) => (lastUsed.get(b.o.id) ?? 0) - (lastUsed.get(a.o.id) ?? 0) || a.order - b.order)
    .map((x) => x.o);

  const [outletId, setOutletId] = useState<string | null>(
    editing?.outletId ?? outlets[0]?.id ?? null,
  );
  const [text, setText] = useState<string>(weightText(editing?.grams ?? roomG, unit));
  // A destination added from here is chosen when the screen comes back.
  useEffect(() => {
    if (outletId === null && outlets[0]) setOutletId(outlets[0].id);
  }, [outletId, outlets]);

  if (!lot || !crop)
    return (
      <Empty
        icon="tag"
        title="This lot is empty"
        hint="Its crates were deleted or moved to another lot."
      />
    );

  const code = lotLabel(crop.code, lot.day, today);
  const typed = parseWeight(text, unit);
  // "All of it" typed back in pounds can be a gram off; it still means all of it.
  const grams =
    typed !== null && weightText(typed, unit) === weightText(roomG, unit) ? roomG : typed;
  const over = grams !== null && grams > roomG;
  const valid = outletId !== null && grams !== null && grams > 0 && !over;

  const save = (): void => {
    if (!valid || grams === null || outletId === null) return;
    const entry: Dispatch = {
      id: editing?.id ?? newId(),
      cropId: lot.cropId,
      day: lot.day,
      outletId,
      grams,
      at: editing?.at ?? Date.now(),
    };
    if (!act((f) => (editing ? saveDispatch(f, entry) : addDispatch(f, entry)))) return;
    saved();
    const after = lotOf(getSnapshot().farm, lot.cropId, lot.day);
    if (after && after.leftG === 0 && lot.leftG > 0) {
      // The lot is fully accounted for: the moment the log was for.
      track('feature_used', { feature: 'lot_sent' });
      review.completed();
      askAboutNotes();
    }
    back();
  };
  const remove = (): void => {
    if (!editing) return;
    Alert.alert(
      'Delete this entry?',
      `${formatWeight(editing.grams, unit)} goes back to lot ${code}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (act((f) => removeDispatch(f, editing.id))) back();
          },
        },
      ],
    );
  };
  const short = height < 700;

  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <Stack.Screen
        options={{
          title: editing ? 'Correct entry' : `Send ${code}`,
          headerRight: editing
            ? () => (
                <IconButton icon="delete" label="Delete entry" color={p.cull} onPress={remove} />
              )
            : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={{ ...sides(inset), paddingTop: 8, paddingBottom: 16, gap: 14 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: 6 }}>
          <ColumnHead>Goes to</ColumnHead>
          {outlets.length === 0 ? (
            <Empty
              icon="truck"
              title="No destinations yet"
              hint="A market, a box scheme, a kitchen, or the compost heap."
            >
              <QuietAction
                label="Add destination"
                icon="add"
                onPress={() => go({ pathname: '/entry', params: { kind: 'outlet' } })}
              />
            </Empty>
          ) : (
            <TagRow
              name="Destination"
              value={outletId}
              onChange={setOutletId}
              choices={outlets.map((o) => ({
                value: o.id,
                label: o.name,
                icon: KINDS[o.kind].icon,
                spoken: `${o.name}, ${KINDS[o.kind].label}`,
              }))}
              trailing={
                <IconButton
                  icon="add"
                  label="Add destination"
                  onPress={() => go({ pathname: '/entry', params: { kind: 'outlet' } })}
                />
              }
            />
          )}
        </View>

        <View
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Sending ${text === '' ? 'nothing yet' : `${text} ${unit}`} of ${formatWeight(roomG, unit)} left`}
          style={{
            backgroundColor: p.sheet,
            borderWidth: 1,
            borderColor: over ? p.cull : p.rule,
            borderRadius: CORNER,
            paddingHorizontal: 14,
            paddingVertical: 10,
            gap: 2,
          }}
        >
          <Text style={{ color: p.faded, fontSize: 14 }}>{`${crop.name} to send`}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <Stamp
              size={short ? 40 : 52}
              color={text === '' ? p.faded : p.ink}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ flexShrink: 1 }}
            >
              {text === '' ? '0' : text}
            </Stamp>
            <Stamp size={20} color={p.faded} style={{ paddingBottom: 8 }}>
              {unit}
            </Stamp>
          </View>
          <Text
            style={{
              color: over ? p.cull : p.faded,
              fontSize: 15,
              fontWeight: over ? '600' : '400',
            }}
          >
            {over
              ? `Only ${formatWeight(roomG, unit)} is left in this lot.`
              : `of ${formatWeight(roomG, unit)} left`}
          </Text>
        </View>
        <QuietAction
          label="All of it"
          icon="done"
          spoken={`All ${formatWeight(roomG, unit)}`}
          onPress={() => setText(weightText(roomG, unit))}
          disabled={roomG <= 0}
        />
        <Keypad onKey={(key) => setText((t) => pressKey(t, key))} keyHeight={short ? 50 : 60} />
      </ScrollView>
      <View
        style={{
          ...sides(inset),
          paddingTop: 10,
          paddingBottom: inset.bottom + 10,
          borderTopWidth: 1,
          borderColor: p.rule,
          backgroundColor: p.paper,
        }}
      >
        <MainAction
          label={editing ? 'Save' : 'Send'}
          icon="truck"
          onPress={save}
          disabled={!valid}
        />
      </View>
    </View>
  );
}
