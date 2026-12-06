import { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { historyEntries, type HistoryEntry } from '../../src/domain/index.ts';
import { useRecords } from '../../src/state/AppState';
import { Button } from '../../src/ui/controls';
import { HistoryRow } from '../../src/ui/HistoryRow';
import { EmptyState, ScreenTitle } from '../../src/ui/layout';
import { ListScreen } from '../../src/ui/ListScreen';
import { useNow } from '../../src/ui/motion';

export default function History() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sites, visits, today } = useRecords();
  const now = useNow(60_000);
  const site = sites.find((s) => s.id === id);
  const entries = useMemo(() => (site ? historyEntries(site, visits, today) : []), [site, visits, today]);
  return (
    <ListScreen<HistoryEntry>
      data={entries}
      keyExtractor={(e) => e.key}
      getItemType={(e) => e.kind}
      header={<ScreenTitle icon="history" title={site?.name ?? 'History'} />}
      empty={<EmptyState icon="history" title="No visits yet"><Button label="Back" icon="chevronLeft" kind="quiet" onPress={() => router.back()} /></EmptyState>}
      renderItem={(e) => <HistoryRow entry={e} now={now} />}
    />
  );
}
