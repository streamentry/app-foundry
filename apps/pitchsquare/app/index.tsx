import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { JobSummary } from '../src/domain/summary';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, HeaderLink, PanelHeader, ScreenFooter } from '../src/ui/components';
import { JobRow } from '../src/ui/JobRow';
import { fonts, RADIUS, space, usePitchTheme } from '../src/ui/theme';

function EmptyJobs() {
  const { p } = usePitchTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>Start a roof job</Text>
      <Body muted>
        Add a client, then enter each roof plane as a footprint and a pitch. PitchSquare works out sloped area, squares, waste and
        bundles, prices them from your own price list and makes a PDF estimate. Everything stays on this device.
      </Body>
    </View>
  );
}

export default function Jobs() {
  const { p } = usePitchTheme();
  const insets = useSafeAreaInsets();
  const { loading, error, summaries, settings, priceItems } = useRecords();

  const header = (
    <View>
      <View style={{ paddingTop: insets.top + space.s }} />
      <PanelHeader
        title="Roof jobs"
        note="Squares and the estimate total for each job, from the measurements and prices you enter."
        right={(
          <View style={styles.links}>
            <HeaderLink label="Prices" accessibilityLabel="Price list" onPress={() => router.push('/prices')} />
            <HeaderLink label="Settings" onPress={() => router.push('/settings')} />
          </View>
        )}
      />
      {error ? <Banner tone="error" text={`Jobs could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading jobs" color={p.accent} /> : null}
      {!loading && !error && summaries.length === 0 ? <EmptyJobs /> : null}
      {!loading && summaries.length > 0 && priceItems.length === 0 ? (
        <Body muted>Add prices in your price list to get an estimate total for each job.</Body>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <FlashList<JobSummary>
        data={summaries}
        keyExtractor={(s) => s.job.id}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 + insets.bottom }}
        renderItem={({ item }) => (
          <JobRow summary={item} symbol={settings.currency} onPress={() => router.push({ pathname: '/job/[id]', params: { id: item.job.id } })} />
        )}
      />
      <ScreenFooter footer={<Button label={summaries.length ? 'New job' : 'Start a roof job'} onPress={() => router.push('/job-form')} />} />
    </View>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', gap: space.s },
  empty: { borderWidth: 1, borderRadius: RADIUS, padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, fontWeight: '700', marginBottom: space.s },
});
