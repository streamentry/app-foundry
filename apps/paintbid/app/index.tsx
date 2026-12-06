import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { deletedLabel, type Quote, type Tombstone } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Button, EmptyState, IconButton } from '../src/ui/components';
import { FirstRun, OpenSummary, RecoveryCard } from '../src/ui/HomeParts';
import { ListScreen } from '../src/ui/ListScreen';
import { QuoteCard } from '../src/ui/QuoteCard';
import { Icon } from '@foundry/icons';
import { fonts, space, tabular, useBidTheme } from '../src/ui/theme';

type Item = { readonly kind: 'quote'; readonly quote: Quote } | { readonly kind: 'deleted'; readonly tombstone: Tombstone };
const numberOf = (i: Item): number => (i.kind === 'quote' ? i.quote.number : i.tombstone.number);

/** A deleted draft keeps its number on the list so a gap is explained. */
function DeletedRow({ tombstone, prefix }: { tombstone: Tombstone; prefix: string }) {
  const { p } = useBidTheme();
  return (
    <View accessible accessibilityLabel={`${deletedLabel(prefix, tombstone.number)}, ${tombstone.deletedOn}. The number is not reused.`} style={styles.deleted}>
      <Icon name="void" size={18} color={p.void} />
      <Text style={[styles.deletedText, tabular, { color: p.muted }]}>{`${deletedLabel(prefix, tombstone.number)}  ${tombstone.deletedOn}`}</Text>
    </View>
  );
}

export default function Home() {
  const { p } = useBidTheme();
  const { loading, error, quotes, tombstones, settings, sep, refresh } = useRecords();
  const items: Item[] = [
    ...quotes.map((quote): Item => ({ kind: 'quote', quote })),
    ...tombstones.map((tombstone): Item => ({ kind: 'deleted', tombstone })),
  ].sort((a, b) => numberOf(b) - numberOf(a));
  const newQuote = () => router.push('/quote-form');
  const ready = !loading && !error && settings.setupDone;

  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>Quotes</Text>
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {error ? <RecoveryCard error={error} refresh={refresh} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading quotes" color={p.accent} /> : null}
      {!loading && !error && !settings.setupDone ? <FirstRun settings={settings} refresh={refresh} /> : null}
      {ready && quotes.length > 0 ? <OpenSummary quotes={quotes} /> : null}
    </View>
  );

  return (
    <ListScreen<Item>
      data={ready ? items : []}
      keyExtractor={(i) => (i.kind === 'quote' ? i.quote.id : `deleted-${i.tombstone.number}`)}
      getItemType={(i) => i.kind}
      header={header}
      empty={ready ? (
        <EmptyState icon="crafts" title="No quotes yet">
          <Button label="New quote" icon="add" onPress={newQuote} />
        </EmptyState>
      ) : undefined}
      renderItem={(i) => (i.kind === 'quote'
        ? <QuoteCard quote={i.quote} sep={sep} onPress={() => router.push({ pathname: '/quote/[id]', params: { id: i.quote.id } })} />
        : <DeletedRow tombstone={i.tombstone} prefix={settings.prefix} />)}
      footer={ready && quotes.length > 0 ? <Button label="New quote" icon="add" onPress={newQuote} /> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.m },
  title: { fontFamily: fonts.heading, fontSize: 32, fontWeight: '800', letterSpacing: -0.4 },
  deleted: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 44, paddingHorizontal: space.s, marginBottom: space.s },
  deletedText: { fontFamily: fonts.body, fontSize: 14 },
});
