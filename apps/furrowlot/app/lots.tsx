import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { findLots, lotLabel, type Lot } from '../src/domain/lots.ts';
import { go } from '../src/nav.ts';
import { useFarm } from '../src/store.ts';
import { Empty, QuietAction, TagRow } from '../src/ui/kit.tsx';
import { LotTag } from '../src/ui/LotTag.tsx';
import { CORNER, sides, usePaint } from '../src/ui/theme.ts';
import { Glyph, Text } from '../src/ui/type.tsx';
import { useToday } from '../src/useToday.ts';
import { KINDS, dayWords, plural } from '../src/words.ts';

const ANY = '';

/**
 * Every lot there has ever been, newest first. The code read off a crate, a crop, a bed or a month and day finds
 * it; a destination narrows it to what went there. This is where "which bed did those carrots come from?" starts.
 */
export default function LotsScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const today = useToday();
  const { farm, settings } = useFarm();
  const { outlet: asked } = useLocalSearchParams<{ outlet?: string }>();
  const [query, setQuery] = useState('');
  const [outletId, setOutletId] = useState<string>(asked ?? ANY);
  // Destinations that have received something, deleted ones included: their lots are still theirs.
  const used = new Set(farm.dispatches.map((d) => d.outletId));
  const outlets = farm.outlets.filter((o) => used.has(o.id));
  const found = findLots(farm, { query, outletId: outletId === ANY ? null : outletId });
  const all = farm.picks.length > 0;

  const row = ({ item }: { item: Lot }) => {
    const crop = farm.crops.find((c) => c.id === item.cropId);
    return (
      <View style={{ ...sides(inset), paddingBottom: 8 }}>
        <LotTag
          lot={item}
          code={lotLabel(crop?.code ?? '???', item.day, today)}
          crop={crop?.name ?? 'Unknown crop'}
          when={dayWords(item.day, today)}
          unit={settings.weight}
          onPress={() => go({ pathname: '/lot', params: { crop: item.cropId, day: item.day } })}
        />
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <View style={{ ...sides(inset), paddingTop: 8, paddingBottom: 10, gap: 10 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            minHeight: 52,
            borderWidth: 1,
            borderColor: p.rule,
            borderRadius: CORNER,
            backgroundColor: p.sheet,
            paddingStart: 12,
          }}
        >
          <Glyph name="search" size={18} color={p.soil} />
          <TextInput
            accessibilityLabel="Find a lot by code, crop, bed or date"
            placeholder="CAR-0715, carrots, North 1"
            placeholderTextColor={p.faded}
            defaultValue={query}
            onChangeText={setQuery}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            style={{ flex: 1, minHeight: 50, color: p.ink, fontSize: 18, textAlign: 'auto' }}
          />
        </View>
        {outlets.length > 0 ? (
          <TagRow
            name="Sent to"
            value={outletId}
            onChange={setOutletId}
            choices={[
              { value: ANY, label: 'Anywhere', spoken: 'Sent anywhere or not at all' },
              ...outlets.map((o) => ({
                value: o.id,
                label: o.name,
                icon: KINDS[o.kind].icon,
                spoken: `Sent to ${o.name}`,
              })),
            ]}
          />
        ) : null}
        {all ? (
          <Text accessibilityLiveRegion="polite" style={{ color: p.faded, fontSize: 14 }}>
            {plural(found.length, 'lot')}
          </Text>
        ) : null}
      </View>
      {found.length === 0 ? (
        all ? (
          <Empty
            icon="search"
            title="No lot matches"
            hint="Try the three letters of the crop, or the month and day."
          />
        ) : (
          <Empty icon="tag" title="No lots yet" hint="The first crate you weigh starts one.">
            <QuietAction label="Weigh crate" icon="scale" onPress={() => go('/weigh')} />
          </Empty>
        )
      ) : (
        <FlashList
          data={found}
          renderItem={row}
          keyExtractor={(lot) => lot.key}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: inset.bottom + 24 }}
        />
      )}
    </View>
  );
}
