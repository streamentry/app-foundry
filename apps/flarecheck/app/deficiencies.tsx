import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRecords } from '../src/state/AppState';
import { Body } from '../src/ui/components';
import { DeficiencyRow } from '../src/ui/Rows';
import { space, useFlareTheme } from '../src/ui/theme';

export default function Deficiencies() {
  const { p } = useFlareTheme();
  const insets = useSafeAreaInsets();
  const { openDeficiencies, sites } = useRecords();
  const names = new Map(sites.map((s) => [s.id, s.name]));
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={openDeficiencies}
        keyExtractor={(d) => d.id}
        ListEmptyComponent={<Body muted>No open deficiencies</Body>}
        renderItem={({ item }) => (
          <DeficiencyRow deficiency={item} siteName={names.get(item.siteId)} onPress={() => router.push({ pathname: '/deficiency/[id]', params: { id: item.id } })} />
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: 40 + insets.bottom }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
