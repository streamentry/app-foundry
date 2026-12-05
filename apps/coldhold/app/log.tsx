import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { groupByDay, recheckIndex, type DayGroup } from '../src/domain/log.ts';
import { useHold } from '../src/state/AppState';
import { Body, Button } from '../src/ui/components';
import { LogDay } from '../src/ui/LogDay';
import { LogToolbar } from '../src/ui/LogToolbar';
import { useLogData } from '../src/ui/useLogData.ts';
import { space, useHoldTheme } from '../src/ui/theme.ts';

const PAGE_DAYS = 14;

export default function Log() {
  const { p } = useHoldTheme();
  const { units, scale } = useHold();
  const [days, setDays] = useState(PAGE_DAYS);
  const { data, error } = useLogData(days);
  const groups = useMemo<DayGroup[]>(() => (data ? groupByDay(data.readings, data.ticks) : []), [data]);
  const rechecks = useMemo(() => recheckIndex(data?.readings ?? []), [data]);
  const unitById = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={groups}
        keyExtractor={(d) => d.date}
        renderItem={({ item }) => <LogDay day={item} unitById={unitById} scale={scale} rechecks={rechecks} />}
        ListHeaderComponent={<LogToolbar error={error} />}
        ListEmptyComponent={data ? <Body muted>No readings in the last {days} days yet. Record one from the board.</Body> : <ActivityIndicator accessibilityLabel="Loading log" color={p.accent} />}
        ListFooterComponent={groups.length > 0 ? <Button kind="quiet" label={`Show ${PAGE_DAYS} earlier days`} onPress={() => setDays((d) => d + PAGE_DAYS)} /> : null}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: space.l, paddingBottom: 48 },
});
