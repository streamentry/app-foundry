import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteEntry } from '../../src/data/repository';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, Missing, PageHeader, Screen } from '../../src/ui/components';
import { space, tabular, useTailTheme } from '../../src/ui/theme';
import { displayTenths } from '../../src/ui/numbers';

function Line({ label, value }: { label: string; value: string }) {
  const { p } = useTailTheme();
  if (!value) return null;
  return (
    <View style={styles.line} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.label, { color: p.muted }]}>{label.toUpperCase()}</Text>
      <Text style={[styles.value, { color: p.ink }]}>{value}</Text>
    </View>
  );
}

export default function EntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { entries, items, aircraft, refresh } = useRecords();
  const [error, setError] = useState<string | null>(null);
  const entry = entries.find((e) => e.id === id);
  if (!entry) return <Missing text="This entry is no longer in your records." onClose={() => router.back()} />;
  const tail = aircraft.find((a) => a.id === entry.aircraftId)?.tail ?? '';
  const names = entry.itemIds.map((i) => items.find((x) => x.id === i)?.name).filter((n): n is string => Boolean(n));

  const remove = () => {
    Alert.alert(
      'Delete this entry?',
      `“${entry.description}” on ${entry.date} will be removed from your logbook. Items it satisfied keep the last-done values they were given; edit an item if one is wrong. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete entry', style: 'destructive', onPress: async () => {
            try {
              await deleteEntry(entry.id);
              await refresh();
              router.back();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This entry could not be deleted.');
            }
          },
        },
      ],
    );
  };

  return (
    <Screen>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <PageHeader reference={`${tail} · ${entry.date}`} title={entry.description} />
      <Line label="Tach" value={`${displayTenths(entry.tachTenths)} hr`} />
      <Line label="Performed by" value={entry.performedBy} />
      <Line label="Certificate number" value={entry.certNumber} />
      <Line label="Items satisfied" value={names.join(', ')} />
      <Line label="Parts and notes" value={entry.notes} />
      <Body muted>Entries are your own record and cannot be edited. To fix a mistake, delete the entry and log it again.</Body>
      <Button kind="danger" label="Delete this entry" onPress={remove} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { marginBottom: space.l },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1.1 },
  value: { fontSize: 18, lineHeight: 25, marginTop: 2, ...tabular, fontWeight: '500' },
});
