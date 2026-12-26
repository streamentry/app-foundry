import { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { dayState, isOpen } from '../../src/domain/index.ts';
import { recentDays } from '../../src/domain/recentDays.ts';
import { useRecords } from '../../src/state/AppState';
import { ChecklistView } from '../../src/ui/ChecklistView';
import { DayStrip } from '../../src/ui/DayStrip';
import { Button, IconButton } from '../../src/ui/controls';
import { Banner, EmptyState, Screen, ScreenTitle } from '../../src/ui/layout';
import { SiteInfo } from '../../src/ui/SiteInfo';
import { space } from '../../src/ui/theme';
import { useStartVisit } from '../../src/ui/useStartVisit';
import { StateChip } from '../../src/ui/visuals';

export default function SiteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sites, areas, tasks, visits, today } = useRecords();
  const startVisit = useStartVisit();
  const [error, setError] = useState<string | null>(null);
  const site = sites.find((s) => s.id === id);
  const days = useMemo(() => (site ? recentDays(site, visits, today, Date.now(), 28) : []), [site, visits, today]);

  if (!site) {
    return (
      <Screen>
        <EmptyState icon="broom" title="This site was removed">
          <Button label="Back home" icon="home" onPress={() => router.dismissTo('/')} />
        </EmptyState>
      </Screen>
    );
  }
  const resuming = visits.some((v) => v.siteId === site.id && isOpen(v));
  const state = dayState(site, visits, today, today, Date.now());
  const start = () => startVisit(site.id).catch((e: unknown) => setError(e instanceof Error ? e.message : 'The visit could not be started.'));

  return (
    <Screen footer={<Button label={resuming ? 'Resume visit' : 'Start visit'} icon="play" accessibilityLabel={`${resuming ? 'Resume' : 'Start'} a visit at ${site.name}`} onPress={() => void start()} />}>
      <ScreenTitle
        icon="business"
        title={site.name}
        right={<IconButton icon="edit" label="Edit site" onPress={() => router.push({ pathname: '/site-form', params: { id: site.id } })} />}
      />
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <View style={styles.chip}><StateChip state={state} /></View>
      <DayStrip days={days} />
      <SiteInfo site={site} onError={setError} />
      <View style={styles.row}>
        <View style={styles.grow}><Button kind="quiet" label="History" icon="history" onPress={() => router.push({ pathname: '/history/[id]', params: { id: site.id } })} /></View>
        <View style={styles.grow}><Button kind="quiet" label="Report" icon="document" onPress={() => router.push({ pathname: '/report/[id]', params: { id: site.id } })} /></View>
      </View>
      <ChecklistView siteId={site.id} areas={areas} tasks={tasks} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chip: { marginBottom: space.m },
  row: { flexDirection: 'row', gap: space.s },
  grow: { flex: 1 },
});
