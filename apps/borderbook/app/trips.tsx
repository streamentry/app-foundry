import { useMemo } from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { placesUsed, sortTrips, type Trip } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState } from '../src/ui/components';
import { space, useBorderTheme } from '../src/ui/theme';
import { TripRow } from '../src/ui/TripRow';

export default function Trips() {
  const { records, today } = useApp();
  const { p } = useBorderTheme();
  const insets = useSafeAreaInsets();
  const trips = useMemo(() => sortTrips(records.trips), [records.trips]);
  const order = useMemo(() => placesUsed(records.trips), [records.trips]);
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={trips}
        keyExtractor={(t) => t.id}
        renderItem={({ item }: { item: Trip }) => <TripRow trip={item} today={today} order={order} onPress={() => router.push({ pathname: '/trip-form', params: { id: item.id } })} />}
        ListEmptyComponent={(
          <EmptyState icon="travel" title="No trips yet">
            <Button icon="add" label="Add trip" accessibilityLabel="Add a trip" onPress={() => router.push('/trip-form')} />
          </EmptyState>
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l }}
      />
      {trips.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Add trip" accessibilityLabel="Add a trip" onPress={() => router.push('/trip-form')} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
