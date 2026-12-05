import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { deletedLabel } from '../src/domain/index.ts';
import { useRecords, type BidEntry } from '../src/state/AppState';
import { Button, EmptyState, IconButton, PageHeader } from '../src/ui/components';
import { BidCard } from '../src/ui/BidCard';
import { ListScreen } from '../src/ui/ListScreen';
import { FirstRun, Recovery } from '../src/ui/Recovery';
import { fonts, space, tabular, useWalkTheme } from '../src/ui/theme';

type Row =
  | { readonly kind: 'bid'; readonly key: string; readonly number: number; readonly entry: BidEntry }
  | { readonly kind: 'deleted'; readonly key: string; readonly number: number; readonly on: string };

/** A skipped number stays visible so a gap in the sequence is never a mystery. */
function DeletedRow({ number, on }: { number: number; on: string }) {
  const { p } = useWalkTheme();
  return (
    <View accessible accessibilityLabel={`${deletedLabel(number)} on ${on}. The number is not reused.`} style={[styles.deleted, { borderColor: p.rule }]}>
      <Icon name="void" size={16} color={p.void} />
      <Text style={[styles.deletedText, tabular, { color: p.muted }]}>{`${deletedLabel(number)} · ${on}`}</Text>
    </View>
  );
}

export default function Home() {
  const { p } = useWalkTheme();
  const { loading, error, entries, tombstones, settings, today, refresh } = useRecords();
  const newBid = () => router.push('/bid-form');
  const rows: Row[] = [
    ...entries.map((entry): Row => ({ kind: 'bid', key: entry.bid.id, number: entry.bid.number, entry })),
    ...tombstones.map((t): Row => ({ kind: 'deleted', key: `deleted-${t.number}`, number: t.number, on: t.deletedOn })),
  ].sort((a, b) => b.number - a.number);
  const first = !loading && !error && entries.length === 0;

  const header = (
    <View>
      <PageHeader
        icon="home"
        reference={`BIDWALK · ${today}`}
        title="Bids"
        right={<IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Recovery error={error} refresh={refresh} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading bids" color={p.accent} /> : null}
      {first && !settings.businessName ? <FirstRun refresh={refresh} /> : null}
      {first ? (
        <EmptyState icon="home" title="No bids yet">
          <Button icon="add" label="New bid" accessibilityLabel="Start a new bid" onPress={newBid} />
        </EmptyState>
      ) : null}
    </View>
  );

  return (
    <ListScreen<Row>
      data={rows}
      keyExtractor={(r) => r.key}
      header={header}
      renderItem={(r) => (r.kind === 'bid'
        ? <BidCard entry={r.entry} onPress={() => router.push({ pathname: '/bid/[id]', params: { id: r.entry.bid.id } })} />
        : <DeletedRow number={r.number} on={r.on} />)}
      footer={entries.length > 0 ? <Button icon="add" label="New bid" accessibilityLabel="Start a new bid" onPress={newBid} /> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  deleted: { flexDirection: 'row', alignItems: 'center', gap: space.s, borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, padding: space.m, marginBottom: space.l },
  deletedText: { fontFamily: fonts.body, fontSize: 14 },
});
