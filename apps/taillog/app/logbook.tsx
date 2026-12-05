import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { StyleSheet, View } from 'react-native';
import { sortLog } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Body, Button, Missing, PageHeader, ScreenFooter } from '../src/ui/components';
import { LogHeader, LogRow } from '../src/ui/LogRow';
import { space, useTailTheme } from '../src/ui/theme';

export default function Logbook() {
  const { p } = useTailTheme();
  const { selected, entries, items } = useRecords();
  if (!selected) return <Missing text="Add an aircraft first." onClose={() => router.back()} />;
  const own = sortLog(entries.filter((e) => e.aircraftId === selected.id));

  return (
    <View style={[styles.flex, { backgroundColor: p.canvas }]}>
      <FlashList
        data={own}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={(
          <View>
            <PageHeader
              reference={`${selected.tail} · ${own.length === 1 ? '1 ENTRY' : `${own.length} ENTRIES`}`}
              title="Logbook"
              note="Your personal record of work done, newest first. It is not the official logbook."
            />
            {own.length > 0 ? <LogHeader /> : null}
          </View>
        )}
        ListEmptyComponent={<Body muted>No entries yet. Log maintenance to record what was done, who did it, and which items it covers.</Body>}
        renderItem={({ item }) => (
          <LogRow entry={item} items={items} onPress={() => router.push({ pathname: '/entry/[id]', params: { id: item.id } })} />
        )}
      />
      <ScreenFooter><Button label="Log maintenance" onPress={() => router.push('/log-form')} /></ScreenFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: space.l, paddingBottom: 140 },
});
