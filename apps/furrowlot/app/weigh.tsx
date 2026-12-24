import { useEffect, useState } from 'react';
import { Alert, ScrollView, View, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { addDays } from '../src/domain/dates.ts';
import { MAX_COUNT, addPick, removePick, savePick } from '../src/domain/farm.ts';
import { lastBedFor, lastCrate, recentFirst } from '../src/domain/habits.ts';
import { pressKey } from '../src/domain/keypad.ts';
import type { Pick } from '../src/domain/types.ts';
import {
  MAX_GRAMS,
  formatWeight,
  netGrams,
  parseWeight,
  weightText,
} from '../src/domain/weight.ts';
import { saved } from '../src/haptics.ts';
import { newId } from '../src/ids.ts';
import { back, go } from '../src/nav.ts';
import { markSaved, useFarm } from '../src/store.ts';
import { Keypad } from '../src/ui/Keypad.tsx';
import { ColumnHead, IconButton, MainAction, Stepper, TagRow } from '../src/ui/kit.tsx';
import { SavedBar } from '../src/ui/SavedBar.tsx';
import { CORNER, sides, usePaint } from '../src/ui/theme.ts';
import { Stamp, Text } from '../src/ui/type.tsx';
import { useToday } from '../src/useToday.ts';
import { dayWords } from '../src/words.ts';

const LOOSE = '';

export default function WeighScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const track = useTrack();
  const today = useToday();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { farm, settings } = useFarm();
  const unit = settings.weight;
  const editing = id ? farm.picks.find((x) => x.id === id) : undefined;

  const crops = recentFirst(farm.crops, farm.picks, (x) => x.cropId);
  const beds = recentFirst(farm.beds, farm.picks, (x) => x.bedId);
  const containers = farm.containers.filter((c) => !c.retired || c.id === editing?.containerId);
  const start = lastCrate(farm);

  const [cropId, setCropId] = useState<string | null>(editing?.cropId ?? crops[0]?.id ?? null);
  const [bedId, setBedId] = useState<string | null>(
    editing?.bedId ?? (crops[0] ? lastBedFor(farm, crops[0].id) : null) ?? beds[0]?.id ?? null,
  );
  const [containerId, setContainerId] = useState<string>(
    editing ? (editing.containerId ?? LOOSE) : (start?.containerId ?? LOOSE),
  );
  const [count, setCount] = useState<number>(editing?.count ?? start?.count ?? 1);
  const [text, setText] = useState<string>(editing ? weightText(editing.grossG, unit) : '');
  const [day, setDay] = useState<string>(editing?.day ?? today);

  // A crop or bed added from here is chosen when the screen comes back.
  useEffect(() => {
    if (cropId === null && crops[0]) setCropId(crops[0].id);
    if (bedId === null && beds[0]) setBedId(beds[0].id);
  }, [cropId, bedId, crops, beds]);

  const container = containers.find((c) => c.id === containerId);
  // A corrected crate keeps the weight its containers had when it was weighed, unless the container is changed.
  const tareG = container
    ? editing && editing.containerId === container.id
      ? editing.tareG
      : container.tareG
    : 0;
  const boxes = container ? Math.max(1, count) : 0;
  const grossG = parseWeight(text, unit);
  const netG = grossG === null ? 0 : netGrams(grossG, tareG, boxes);
  const valid =
    cropId !== null && bedId !== null && grossG !== null && grossG <= MAX_GRAMS && netG > 0;

  const chooseCrop = (next: string): void => {
    setCropId(next);
    const usual = lastBedFor(farm, next);
    if (usual) setBedId(usual);
  };

  const save = (): void => {
    if (!valid || grossG === null) return;
    const pick: Pick = {
      id: editing?.id ?? newId(),
      cropId,
      bedId,
      day,
      at: editing?.at ?? Date.now(),
      grossG,
      containerId: container?.id ?? null,
      count: boxes,
      tareG,
    };
    if (!act((f) => (editing ? savePick(f, pick) : addPick(f, pick)))) return;
    saved();
    if (editing) {
      back();
      return;
    }
    track('feature_used', { feature: 'crate_weighed' });
    markSaved(pick.id);
    // The next crate is usually the same crop from the same bed: only the number is cleared.
    setText('');
  };

  const remove = (): void => {
    if (!editing) return;
    Alert.alert(
      'Delete this crate?',
      `${formatWeight(netGrams(editing.grossG, editing.tareG, editing.count), unit)} leaves its lot.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (act((f) => removePick(f, editing.id))) back();
          },
        },
      ],
    );
  };

  const days = [
    today,
    addDays(today, -1),
    ...(editing && ![today, addDays(today, -1)].includes(editing.day) ? [editing.day] : []),
  ];
  const short = height < 700;

  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <Stack.Screen
        options={{
          title: editing ? 'Correct crate' : 'Weigh',
          headerRight: editing
            ? () => (
                <IconButton icon="delete" label="Delete crate" color={p.cull} onPress={remove} />
              )
            : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={{ ...sides(inset), paddingTop: 8, paddingBottom: 16, gap: 14 }}
        keyboardShouldPersistTaps="handled"
      >
        {editing ? null : <SavedBar />}
        <View style={{ gap: 6 }}>
          <ColumnHead>Crop</ColumnHead>
          <TagRow
            name="Crop"
            value={cropId}
            onChange={chooseCrop}
            choices={crops.map((c) => ({ value: c.id, label: c.name }))}
            trailing={
              <IconButton
                icon="add"
                label="Add crop"
                onPress={() => go({ pathname: '/entry', params: { kind: 'crop' } })}
              />
            }
          />
        </View>
        <View style={{ gap: 6 }}>
          <ColumnHead>Bed</ColumnHead>
          <TagRow
            name="Bed"
            value={bedId}
            onChange={setBedId}
            choices={beds.map((b) => ({ value: b.id, label: b.name }))}
            trailing={
              <IconButton
                icon="add"
                label="Add bed"
                onPress={() => go({ pathname: '/entry', params: { kind: 'bed' } })}
              />
            }
          />
        </View>
        <View style={{ gap: 6 }}>
          <ColumnHead>In</ColumnHead>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <View style={{ flexShrink: 1 }}>
              <TagRow
                name="Container"
                value={containerId}
                onChange={setContainerId}
                choices={[
                  { value: LOOSE, label: 'Loose', spoken: 'Loose, no container' },
                  ...containers.map((c) => ({
                    value: c.id,
                    label: c.name,
                    spoken: `${c.name}, ${formatWeight(c.tareG, unit)} each`,
                  })),
                ]}
                trailing={
                  <IconButton
                    icon="add"
                    label="Add container"
                    onPress={() => go({ pathname: '/entry', params: { kind: 'container' } })}
                  />
                }
              />
            </View>
            {container ? (
              <Stepper
                name="containers"
                value={boxes}
                min={1}
                max={MAX_COUNT}
                onChange={setCount}
              />
            ) : null}
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <ColumnHead>Harvested</ColumnHead>
          <TagRow
            name="Harvest day"
            value={day}
            onChange={setDay}
            choices={days.map((d) => ({ value: d, label: dayWords(d, today) }))}
          />
        </View>

        <View
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Scale shows ${text === '' ? 'nothing yet' : `${text} ${unit}`}. Net ${formatWeight(netG, unit)}`}
          style={{
            backgroundColor: p.sheet,
            borderWidth: 1,
            borderColor: p.rule,
            borderRadius: CORNER,
            paddingHorizontal: 14,
            paddingVertical: 10,
            gap: 2,
          }}
        >
          <Text style={{ color: p.faded, fontSize: 14 }}>Scale shows</Text>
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
          <View
            style={{
              borderTopWidth: 1,
              borderColor: p.rule,
              paddingTop: 6,
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Text style={{ color: p.faded, fontSize: 15 }}>
              {container ? `less ${boxes} × ${formatWeight(tareG, unit)}` : 'nothing to take off'}
            </Text>
            <Text style={{ color: p.faded, fontSize: 15 }}>=</Text>
            <Stamp size={20} color={netG > 0 ? p.leaf : p.faded}>
              {formatWeight(netG, unit)}
            </Stamp>
            <Text style={{ color: p.faded, fontSize: 15 }}>net</Text>
          </View>
          {grossG !== null && grossG > 0 && netG === 0 ? (
            <Text style={{ color: p.cull, fontSize: 15, fontWeight: '600' }}>
              The containers weigh as much as that. Check the count.
            </Text>
          ) : null}
        </View>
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
          label={editing ? 'Save' : 'Save crate'}
          icon="check"
          onPress={save}
          disabled={!valid}
        />
      </View>
    </View>
  );
}
