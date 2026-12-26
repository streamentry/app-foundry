import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { siteToday, todayProgress, type Site, type SiteToday } from '../src/domain/index.ts';
import { backupDue, daysSince, oldestVisitStart } from '../src/domain/backupDue.ts';
import { recentIssues } from '../src/domain/openIssues.ts';
import { useDemoRoute } from '../src/demo';
import { shareBackup } from '../src/services/files';
import { useRecords } from '../src/state/AppState';
import { Button, Field, IconButton } from '../src/ui/controls';
import { formatDate } from '../src/ui/format';
import { IssueList } from '../src/ui/IssueList';
import { Banner, EmptyState, Panel, ScreenTitle, SectionLabel } from '../src/ui/layout';
import { ListScreen } from '../src/ui/ListScreen';
import { useNow } from '../src/ui/motion';
import { SiteCard } from '../src/ui/SiteCard';
import { fonts, space, useSweepTheme } from '../src/ui/theme';
import { ProgressRing } from '../src/ui/visuals';

interface Row { readonly site: Site; readonly today: SiteToday; readonly expected: boolean }

const isTodayRow = (t: SiteToday): boolean => t.state !== 'notExpected';

function Summary({ done, total, missedSites }: { done: number; total: number; missedSites: number }) {
  const { p } = useSweepTheme();
  return (
    <Panel>
      <View style={styles.summary}>
        <ProgressRing done={done} total={total} />
        <View style={styles.summaryText}>
          <Text style={[styles.summaryTitle, { color: p.ink }]}>{total === 0 ? 'Nothing expected today' : `${done} of ${total} sites done`}</Text>
          <Text style={[styles.summaryNote, { color: missedSites > 0 ? p.missed : p.muted }]}>
            {missedSites > 0 ? `${missedSites} ${missedSites === 1 ? 'site has' : 'sites have'} missed days this week` : 'No missed days this week'}
          </Text>
        </View>
      </View>
    </Panel>
  );
}

function FirstRun() {
  const { prefs, actions } = useRecords();
  const [name, setName] = useState('');
  if (prefs.onboarded) return null;
  const finish = (businessName: string) => void actions.setPrefs({ businessName, onboarded: true });
  return (
    <Panel>
      <Field label="Business name" value={name} onChangeText={setName} placeholder="Shown on reports" maxLength={80} />
      <View style={styles.row}>
        <View style={styles.grow}><Button label="Save name" icon="save" onPress={() => finish(name.trim())} disabled={name.trim() === ''} /></View>
        <View style={styles.grow}><Button kind="quiet" label="Skip" onPress={() => finish('')} /></View>
      </View>
    </Panel>
  );
}

function LoadError({ message }: { message: string }) {
  const { actions } = useRecords();
  const exportFirst = () => shareBackup().catch((e: unknown) => Alert.alert('Backup failed', e instanceof Error ? e.message : 'The backup could not be made.'));
  const reset = () => Alert.alert(
    'Reset SweepProof?',
    'This erases all data on this device and starts fresh. Export a backup first if you can. This cannot be undone.',
    [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset data', style: 'destructive', onPress: () => void actions.resetDatabase() }],
  );
  return (
    <View>
      <Banner tone="error" text={`Your records could not be opened: ${message}`} />
      <Button label="Export backup" icon="backup" kind="quiet" onPress={exportFirst} />
      <Button label="Reset data" icon="delete" kind="danger" onPress={reset} />
    </View>
  );
}

export default function Home() {
  const { p } = useSweepTheme();
  const { loading, error, sites, visits, today, prefs, actions } = useRecords();
  const now = useNow(60_000);
  const [backupNudgeHidden, setBackupNudgeHidden] = useState(false);
  useDemoRoute(loading);

  const rows = useMemo<Row[]>(() => {
    const all = sites.map((site) => ({ site, today: siteToday(site, visits, today, now) }))
      .map((r) => ({ ...r, expected: isTodayRow(r.today) }));
    const byWindow = (a: Row, b: Row) => (a.site.windowStart ?? 1441) - (b.site.windowStart ?? 1441) || a.site.name.localeCompare(b.site.name);
    return [...all.filter((r) => r.expected).sort(byWindow), ...all.filter((r) => !r.expected).sort(byWindow)];
  }, [sites, visits, today, now]);

  const progress = todayProgress(rows.map((r) => r.today.state));
  const issues = useMemo(() => recentIssues(sites, visits, today, 7), [sites, visits, today]);
  const missedSites = rows.filter((r) => r.today.recentMissed.length > 0).length;
  const start = () => router.push(sites.length === 0 ? '/site-form' : '/pick-site');
  const showBackupNudge = !loading && !error && !backupNudgeHidden && backupDue(prefs.lastBackupAt, Date.now(), oldestVisitStart(visits));
  const backUpNow = async () => {
    try {
      await shareBackup();
      await actions.setPrefs({ lastBackupAt: Date.now() });
    } catch (e: unknown) {
      Alert.alert('Backup failed', e instanceof Error ? e.message : 'The backup could not be made.');
    }
  };

  const header = (
    <View>
      <ScreenTitle
        icon="broom"
        title="Today"
        note={formatDate(today)}
        right={<IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <LoadError message={error} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading sites" color={p.accent} /> : null}
      {!loading && !error ? <FirstRun /> : null}
      {!loading && !error && sites.length > 0 ? <Summary {...progress} missedSites={missedSites} /> : null}
      {showBackupNudge ? (
        <Banner
          text={prefs.lastBackupAt === null ? 'No backup file made yet.' : `No backup file made in ${daysSince(prefs.lastBackupAt, Date.now())} days.`}
          action={{ label: 'Back up', icon: 'backup', accessibilityLabel: 'Share a backup file', onPress: () => void backUpNow() }}
          onDismiss={() => setBackupNudgeHidden(true)}
        />
      ) : null}
      {!loading && !error ? (
        <IssueList issues={issues} onOpen={(id) => router.push({ pathname: '/visit/[id]', params: { id } })} />
      ) : null}
      {!loading && !error && sites.length > 0 ? (
        <SectionLabel icon="business" right={<IconButton icon="add" label="Add site" onPress={() => router.push('/site-form')} />}>Sites</SectionLabel>
      ) : null}
    </View>
  );

  const empty = loading || error ? undefined : (
    <EmptyState icon="broom" title="No sites yet">
      <Button label="Add site" icon="add" accessibilityLabel="Add your first site" onPress={start} />
    </EmptyState>
  );

  return (
    <ListScreen<Row>
      data={rows}
      keyExtractor={(r) => r.site.id}
      header={header}
      empty={empty}
      renderItem={(r) => <SiteCard site={r.site} today={r.today} onPress={() => router.push({ pathname: '/site/[id]', params: { id: r.site.id } })} />}
      footer={sites.length === 0 ? undefined : <Button label="Start visit" icon="play" accessibilityLabel="Start a visit" onPress={start} />}
    />
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  summaryText: { flex: 1, gap: space.xs },
  summaryTitle: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 25, fontWeight: '700' },
  summaryNote: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  row: { flexDirection: 'row', gap: space.s },
  grow: { flex: 1 },
});
