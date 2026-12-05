import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { formatNumberRanges, type Summary } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Button, EmptyState, IconButton, PageHeader, SectionLabel } from '../src/ui/components';
import { ListScreen } from '../src/ui/ListScreen';
import { Recovery } from '../src/ui/Recovery';
import { VehicleCard } from '../src/ui/VehicleCard';
import { fonts, space, tabular, useLiftTheme } from '../src/ui/theme';

function Board({ open, awaiting }: { open: number; awaiting: number }) {
  const { p } = useLiftTheme();
  return (
    <View accessible accessibilityLabel={`${open} open ${open === 1 ? 'vehicle' : 'vehicles'}, ${awaiting} lines awaiting a decision`} style={[styles.board, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.boardCell}>
        <Icon name="travel" size={26} color={p.accent} weight="semibold" />
        <Text style={[styles.boardValue, tabular, { color: p.ink }]}>{open}</Text>
        <Text style={[styles.boardLabel, { color: p.muted }]}>OPEN</Text>
      </View>
      <View style={[styles.divider, { backgroundColor: p.rule }]} />
      <View style={styles.boardCell}>
        <Icon name="soon" size={26} color={awaiting > 0 ? p.watch : p.muted} weight="semibold" />
        <Text style={[styles.boardValue, tabular, { color: awaiting > 0 ? p.watch : p.ink }]}>{awaiting}</Text>
        <Text style={[styles.boardLabel, { color: p.muted }]}>AWAITING DECISION</Text>
      </View>
    </View>
  );
}

function SetupCard() {
  const { p } = useLiftTheme();
  return (
    <View style={[styles.setup, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.setupRow}>
        <Icon name="settings" size={22} color={p.accent} />
        <Text style={[styles.setupTitle, { color: p.ink }]}>Set your shop rate</Text>
      </View>
      <Button kind="quiet" icon="wrench" label="Set up shop" accessibilityLabel="Set your shop name and labor rate" onPress={() => router.push({ pathname: '/rates', params: { first: '1' } })} />
    </View>
  );
}

export default function Home() {
  const { p } = useLiftTheme();
  const { loading, error, summaries, settings, skipped, today, refresh } = useRecords();
  const newInspection = () => router.push('/vehicle-form');
  const open = summaries.filter((s) => s.inspection.status === 'open').length;
  const awaiting = summaries.reduce((n, s) => n + s.awaiting, 0);

  const header = (
    <View>
      <PageHeader eyebrow={`LIFTSHEET  ·  ${today}`} title="Vehicles" right={<IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />} />
      {error ? <Recovery error={error} refresh={refresh} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading inspections" color={p.accent} /> : null}
      {!loading && !error && !settings.onboarded ? <SetupCard /> : null}
      {!loading && !error && summaries.length === 0 ? (
        <EmptyState icon="travel" title="No inspections yet" />
      ) : null}
      {summaries.length > 0 ? <Board open={open} awaiting={awaiting} /> : null}
      {summaries.length > 0 ? <SectionLabel icon="list">Inspections</SectionLabel> : null}
    </View>
  );

  const listFooter = skipped.length > 0 ? (
    <Text style={[styles.skipped, { color: p.muted }]}>{`Skipped numbers (deleted or not saved): ${formatNumberRanges(skipped.length > 200 ? skipped.slice(-200) : skipped)}`}</Text>
  ) : undefined;

  return (
    <ListScreen<Summary>
      data={summaries}
      keyExtractor={(s) => s.inspection.id}
      header={header}
      listFooter={listFooter}
      renderItem={(s) => <VehicleCard summary={s} onPress={() => router.push({ pathname: '/inspection/[id]', params: { id: s.inspection.id } })} />}
      footer={<Button icon="add" label="New inspection" onPress={newInspection} disabled={Boolean(error)} />}
    />
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', alignItems: 'stretch', borderWidth: 1, borderRadius: 14, paddingVertical: space.l, marginBottom: space.s },
  boardCell: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: space.s },
  boardValue: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 40, fontWeight: '800' },
  boardLabel: { fontFamily: fonts.body, fontSize: 12, fontWeight: '800', letterSpacing: 1.1, textAlign: 'center' },
  divider: { width: StyleSheet.hairlineWidth },
  setup: { borderWidth: 1, borderRadius: 14, padding: space.l, marginBottom: space.l },
  setupRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  setupTitle: { fontFamily: fonts.heading, fontSize: 18, fontWeight: '800', flex: 1 },
  skipped: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.m },
});
