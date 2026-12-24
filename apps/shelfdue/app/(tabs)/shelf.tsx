import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ahead, openLines } from '../../src/domain/walk.ts';
import { go } from '../../src/nav.ts';
import { useShop } from '../../src/store.ts';
import { BatchRow } from '../../src/ui/BatchRow.tsx';
import { Empty, IconButton, Label, MainAction } from '../../src/ui/kit.tsx';
import { CORNER, sides, usePaint } from '../../src/ui/theme.ts';
import { Glyph, Head, Text, Word } from '../../src/ui/type.tsx';
import { WeekBars } from '../../src/ui/WeekBars.tsx';
import { useToday } from '../../src/useToday.ts';

/** Search appears once the shelf is long enough to need it. */
const SEARCH_FROM = 8;

export default function ShelfScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const today = useToday();
  const { shop, settings, blocked } = useShop();
  const [query, setQuery] = useState('');

  const lines = useMemo(() => (blocked ? [] : openLines(shop, today)), [shop, today, blocked]);
  const chart = useMemo(() => ahead(lines, today), [lines, today]);
  const q = query.trim().toLocaleLowerCase();
  const found = q
    ? lines.filter(
        (l) =>
          l.product.name.toLocaleLowerCase().includes(q) ||
          l.section.name.toLocaleLowerCase().includes(q),
      )
    : lines;
  const units = lines.reduce((n, l) => n + l.left, 0);

  const header = (
    <View style={{ gap: 14, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Word size={15} color={p.faded} style={{ textTransform: 'uppercase' }}>
            {`${lines.length === 1 ? '1 batch' : `${lines.length} batches`} · ${units === 1 ? '1 unit' : `${units} units`}`}
          </Word>
          <Head size={32} color={p.ink}>
            On the shelf
          </Head>
        </View>
        <IconButton icon="add" label="Add batch" onPress={() => go('/add')} />
      </View>
      {lines.length > 0 ? (
        <Label style={{ paddingVertical: 12, gap: 6 }}>
          <WeekBars ahead={chart} order={settings.order} today={today} />
          {chart.later > 0 ? (
            <Text style={{ color: p.faded, fontSize: 13 }}>
              {`${chart.later} more dated beyond six weeks.`}
            </Text>
          ) : null}
        </Label>
      ) : null}
      {lines.length >= SEARCH_FROM ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: p.label,
            borderRadius: CORNER,
            borderWidth: 1,
            borderColor: p.rule,
            paddingHorizontal: 12,
          }}
        >
          <Glyph name="search" size={18} color={p.faded} />
          <TextInput
            accessibilityLabel="Find a product or section"
            placeholder="Find a product"
            placeholderTextColor={p.faded}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            clearButtonMode="while-editing"
            maxFontSizeMultiplier={1.6}
            style={{ flex: 1, minHeight: 48, fontSize: 17, color: p.ink }}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <FlashList
      data={found}
      keyExtractor={(l) => l.batch.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      contentContainerStyle={{
        ...sides(inset),
        paddingTop: inset.top + 8,
        paddingBottom: 28,
        backgroundColor: p.steel,
      }}
      style={{ backgroundColor: p.steel }}
      renderItem={({ item }) => (
        <BatchRow
          line={item}
          today={today}
          order={settings.order}
          suggest={item.need === 'final' ? settings.finalPct : settings.firstPct}
          showSection
          onPress={() => go({ pathname: '/batch', params: { id: item.batch.id } })}
        />
      )}
      ListEmptyComponent={
        blocked ? (
          <Empty
            icon="warning"
            headline="The log could not be read"
            hint="Open the Walk tab to see what can be done."
          />
        ) : lines.length === 0 ? (
          <Empty
            icon="calendar"
            headline="The shelf is empty"
            hint="Batches you add show here in date order."
          >
            {blocked ? null : (
              <MainAction label="Add batch" icon="add" onPress={() => go('/add')} />
            )}
          </Empty>
        ) : (
          <Empty icon="search" headline="No match" hint="Try fewer letters." />
        )
      }
    />
  );
}
