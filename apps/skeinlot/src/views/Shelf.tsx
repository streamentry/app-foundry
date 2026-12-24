import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { findOnShelf, placesOf, shelfOf, type ShelfYarn } from '../domain/shelf.ts';
import { formatSkeins } from '../domain/stash.ts';
import { isDemo, useKept } from '../state/keep.ts';
import { DO, lotName, SHELF, skeins } from '../strings.ts';
import { Band } from '../ui/Band.tsx';
import { Blank } from '../ui/Blank.tsx';
import { Field } from '../ui/Field.tsx';
import { useBigText, useEdges, useInk } from '../ui/look.ts';
import { Foot } from '../ui/Page.tsx';
import { Choice, MainButton, SoftButton } from '../ui/press.tsx';
import { Dab, SkeinStrip } from '../ui/Skeins.tsx';
import { Words } from '../ui/Words.tsx';

const LOTS_SHOWN = 3;
/** Long lot numbers go on to a second line. */
const LABEL_WIDTH = 92;
const addYarn = (): void => router.push('/yarn-edit');

function YarnBand({ row: { yarn, lots, onHand, free } }: { row: ShelfYarn }) {
  const ink = useInk();
  const big = useBigText();
  const rest = lots.length - LOTS_SHOWN;
  const foot = [yarn.place.trim(), rest > 0 ? SHELF.moreLots(rest) : '']
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        yarn.name,
        yarn.colour,
        free > 0 ? `${skeins(free)} ${SHELF.free}` : SHELF.noneFree,
        skeins(onHand),
        yarn.place,
        SHELF.lots(lots.map((l) => lotName(l.lot.dyeLot))),
      ]
        .filter((t) => t.trim() !== '')
        .join(', ')}
      onPress={() => router.push({ pathname: '/yarn', params: { id: yarn.id } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
    >
      <Band>
        <View
          style={{
            flexDirection: big ? 'column' : 'row',
            gap: 14,
            alignItems: big ? 'flex-start' : 'center',
          }}
        >
          <Dab shade={yarn.shade} />
          <View style={{ flex: big ? undefined : 1 }}>
            <Words set="name">{yarn.name}</Words>
            {yarn.colour.trim() ? <Words set="color">{yarn.colour}</Words> : null}
          </View>
          <View style={{ alignItems: big ? 'flex-start' : 'flex-end' }}>
            <Words set="figure">{formatSkeins(free)}</Words>
            <Words set="small" tone="soft">
              {SHELF.free}
            </Words>
          </View>
        </View>
        {lots.length === 0 ? (
          <Words set="small" tone="soft">
            {SHELF.noLots}
          </Words>
        ) : null}
        {lots.slice(0, LOTS_SHOWN).map(({ lot, held }) => (
          <View
            key={lot.id}
            style={{
              flexDirection: big ? 'column' : 'row',
              gap: big ? 4 : 12,
              alignItems: 'flex-start',
            }}
          >
            <Words set="small" tone="soft" style={big ? {} : { width: LABEL_WIDTH }}>
              {lotName(lot.dyeLot)}
            </Words>
            <SkeinStrip onHand={lot.onHand} held={held} shade={yarn.shade} most={8} />
          </View>
        ))}
        {foot ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="archive" size={15} color={ink.soft} />
            <Words set="small" tone="soft" style={{ flexShrink: 1 }}>
              {foot}
            </Words>
          </View>
        ) : null}
      </Band>
    </Pressable>
  );
}

const Space = () => <View style={{ height: 14 }} />;

export function Shelf({
  searching,
  typed,
  onType,
  place,
  onPlace,
}: {
  searching: boolean;
  typed: string;
  onType: (text: string) => void;
  place: string | null;
  onPlace: (place: string | null) => void;
}) {
  const { stash, sample, settingsLost } = useKept();
  const edges = useEdges();
  const shelf = useMemo(() => shelfOf(stash), [stash]);
  const places = useMemo(() => placesOf(stash), [stash]);
  // A place that was renamed away must not leave an empty shelf behind.
  const at = place !== null && places.includes(place) ? place : null;
  const rows = useMemo(
    () => findOnShelf(shelf, at, searching ? typed : ''),
    [shelf, at, searching, typed],
  );

  if (shelf.length === 0)
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Blank words={SHELF.empty}>
          <MainButton label={DO.addYarn} icon="add" onPress={addYarn} />
        </Blank>
      </ScrollView>
    );
  const everywhere = (): void => {
    onPlace(null);
    onType('');
  };
  return (
    <>
      <FlashList
        data={rows}
        keyExtractor={(r) => r.yarn.id}
        renderItem={({ item }) => <YarnBand row={item} />}
        ItemSeparatorComponent={Space}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          <View style={{ gap: 10, paddingVertical: 10 }}>
            {searching ? (
              <View style={edges}>
                <Field
                  label={SHELF.searchHint}
                  value={typed}
                  onChangeText={onType}
                  autoFocus
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  maxLength={60}
                />
              </View>
            ) : null}
            {places.length > 1 || at !== null ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[edges, { gap: 8 }]}
              >
                <Choice
                  label={SHELF.everywhere}
                  chosen={at === null}
                  onPress={() => onPlace(null)}
                />
                {places.map((p) => (
                  <Choice key={p} label={p} chosen={at === p} onPress={() => onPlace(p)} />
                ))}
              </ScrollView>
            ) : null}
            <View style={edges}>
              <Words set="small" tone="soft">
                {SHELF.summary(
                  rows.length,
                  rows.reduce((sum, r) => sum + r.free, 0),
                )}
              </Words>
              {sample && !isDemo ? (
                <Words set="small" tone="short">
                  {SHELF.sample}
                </Words>
              ) : null}
              {settingsLost ? (
                <View style={{ gap: 8, paddingTop: 6, alignItems: 'flex-start' }}>
                  <Words set="small" tone="short">
                    {SHELF.settingsLost}
                  </Words>
                  <SoftButton
                    label={DO.seeSettings}
                    icon="settings"
                    onPress={() => router.push('/settings')}
                  />
                </View>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          <Blank words={SHELF.noMatch}>
            <SoftButton label={DO.showAll} icon="archive" onPress={everywhere} />
          </Blank>
        }
      />
      <Foot>
        <MainButton label={DO.addYarn} icon="add" onPress={addYarn} />
      </Foot>
    </>
  );
}
