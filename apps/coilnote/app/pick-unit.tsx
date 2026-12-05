import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { StyleSheet, View } from 'react-native';
import { matchesQuery } from '../src/domain/calc';
import { useRecords } from '../src/state/AppState';
import { Body } from '../src/ui/components';
import { EquipmentRow } from '../src/ui/EquipmentRow';
import { Field } from '../src/ui/fields';
import { space, useCoilTheme } from '../src/ui/theme';

/** Chooses the unit for a new check; filters by label, site, make, model or serial. */
export default function PickUnit() {
  const { p } = useCoilTheme();
  const { summaries, unit } = useRecords();
  const [query, setQuery] = useState('');
  const shown = useMemo(() => summaries.filter((s) => matchesQuery(s.equipment, query)), [summaries, query]);

  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <FlashList
        data={shown}
        keyExtractor={(s) => s.equipment.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListHeaderComponent={(
          <Field label="Find a unit" value={query} onChangeText={setQuery} placeholder="Label, site, make, model or serial" autoCorrect={false} maxLength={80} />
        )}
        ListEmptyComponent={<Body muted>No unit matches. Clear the search or add the unit from the home screen.</Body>}
        renderItem={({ item }) => (
          <EquipmentRow
            summary={item}
            unit={unit}
            onPress={() => router.replace({ pathname: '/check', params: { equipmentId: item.equipment.id } })}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: space.l, paddingBottom: 60 },
});
