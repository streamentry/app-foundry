import { useCallback } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { lotLabel, lotsOf, pickNet, unsentLots, type Lot } from '../../src/domain/lots.ts';
import { formatWeight, weightText } from '../../src/domain/weight.ts';
import { go } from '../../src/nav.ts';
import { review } from '../../src/review.ts';
import { startEmpty, useFarm } from '../../src/store.ts';
import {
  ColumnHead,
  Empty,
  IconButton,
  MainAction,
  QuietAction,
  Sheet,
} from '../../src/ui/kit.tsx';
import { LotTag } from '../../src/ui/LotTag.tsx';
import { SavedBar } from '../../src/ui/SavedBar.tsx';
import { sides, usePaint } from '../../src/ui/theme.ts';
import { Glyph, Stamp, Text, Title } from '../../src/ui/type.tsx';
import { useToday } from '../../src/useToday.ts';
import { dayWords, longDay, plural } from '../../src/words.ts';

export default function TodayScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const today = useToday();
  const { farm, settings, blocked } = useFarm();
  const unit = settings.weight;
  useFocusEffect(useCallback(() => review.atRest(), []));

  const lots = lotsOf(farm);
  const todays = lots.filter((l) => l.day === today);
  const waiting = unsentLots(farm).filter((l) => l.day !== today);
  const crates = farm.picks.filter((pick) => pick.day === today);
  const total = crates.reduce((sum, pick) => sum + pickNet(pick), 0);
  const ready = farm.beds.some((b) => !b.retired) && farm.crops.some((c) => !c.retired);

  const tag = (lot: Lot) => {
    const crop = farm.crops.find((c) => c.id === lot.cropId);
    return (
      <LotTag
        key={lot.key}
        lot={lot}
        code={lotLabel(crop?.code ?? '???', lot.day, today)}
        crop={crop?.name ?? 'Unknown crop'}
        when={dayWords(lot.day, today)}
        unit={unit}
        onPress={() => go({ pathname: '/lot', params: { crop: lot.cropId, day: lot.day } })}
      />
    );
  };
  const startOver = (): void =>
    Alert.alert(
      'Start with an empty log?',
      'The data that could not be read stays on this device. Load a copy afterwards (Season, Records) if you kept one.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start empty',
          onPress: () => {
            if (!startEmpty()) Alert.alert('That did not work', 'Try again.');
          },
        },
      ],
    );

  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: inset.top + 8,
          paddingBottom: 24,
          ...sides(inset),
          gap: 18,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Title color={p.ink}>Today</Title>
            <Text style={{ color: p.faded, fontSize: 15 }}>{longDay(today)}</Text>
          </View>
          <IconButton icon="search" label="Find a lot" onPress={() => go('/lots')} />
          <IconButton icon="list" label="Farm setup" onPress={() => go('/setup')} />
          <IconButton icon="settings" label="Settings" onPress={() => go('/settings')} />
        </View>

        {blocked ? (
          <Sheet style={{ paddingVertical: 14, gap: 10, borderColor: p.cull }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Glyph name="warning" size={20} color={p.cull} />
              <Text style={{ flex: 1, color: p.ink, fontSize: 17, fontWeight: '700' }}>
                The saved log could not be read
              </Text>
            </View>
            <Text style={{ color: p.faded, fontSize: 15 }}>
              Nothing is written over it. It stays on this device.
            </Text>
            <QuietAction label="Start empty" icon="restore" onPress={startOver} />
          </Sheet>
        ) : null}

        <View
          accessible
          accessibilityLabel={`${formatWeight(total, unit)} weighed today, ${plural(crates.length, 'crate')}, ${plural(todays.length, 'lot')}`}
          style={{ borderBottomWidth: 2, borderColor: p.ink, paddingBottom: 12 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <Stamp
              size={68}
              color={p.ink}
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{ flexShrink: 1 }}
            >
              {weightText(total, unit)}
            </Stamp>
            <Stamp size={24} color={p.faded} style={{ paddingBottom: 12 }}>
              {unit}
            </Stamp>
          </View>
          <Text
            style={{ color: p.faded, fontSize: 16 }}
          >{`net · ${plural(crates.length, 'crate')} · ${plural(todays.length, 'lot')}`}</Text>
        </View>

        <SavedBar />

        {!ready && !blocked ? (
          <Empty
            icon="area"
            title="No beds or crops yet"
            hint="Name a bed and a crop. Then weigh the first crate."
          >
            <QuietAction
              label="Set up"
              icon="add"
              spoken="Set up beds and crops"
              onPress={() => go('/setup')}
            />
          </Empty>
        ) : null}

        {todays.length > 0 ? (
          <View style={{ gap: 8 }}>
            <ColumnHead>Today's lots</ColumnHead>
            {todays.map(tag)}
          </View>
        ) : ready ? (
          <Empty
            icon="scale"
            title="Nothing weighed today"
            hint="Each crate joins the lot of its crop and day."
          />
        ) : null}

        {waiting.length > 0 ? (
          <View style={{ gap: 8 }}>
            <ColumnHead>Still to send</ColumnHead>
            {waiting.map(tag)}
          </View>
        ) : null}
      </ScrollView>
      <View
        style={{
          ...sides(inset),
          paddingTop: 10,
          paddingBottom: 12,
          borderTopWidth: 1,
          borderColor: p.rule,
          backgroundColor: p.paper,
        }}
      >
        <MainAction
          label="Weigh crate"
          icon="scale"
          onPress={() => go('/weigh')}
          disabled={!ready || blocked}
        />
      </View>
    </View>
  );
}
