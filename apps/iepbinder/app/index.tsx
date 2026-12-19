import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useReviewAtRest } from '@foundry/review-request';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { demoTab } from '../src/demo';
import { review } from '../src/review';
import { useApp } from '../src/state/AppState';
import { Screen } from '../src/ui/components';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { FirstRun } from '../src/ui/FirstRun';
import { ClaimsPage } from '../src/ui/binder/ClaimsPage';
import { IncidentsPage } from '../src/ui/binder/IncidentsPage';
import { MeetingsPage } from '../src/ui/binder/MeetingsPage';
import { OverviewPage } from '../src/ui/binder/OverviewPage';
import { PageTurn, PunchHoles } from '../src/ui/binder/PageFrame';
import { SegmentTabs, TabColumn, useCompactTabs } from '../src/ui/binder/BinderTabs';
import { useBinderTheme, type TabId } from '../src/ui/theme';

function CurrentPage({ tab, goTab }: { tab: TabId; goTab: (id: TabId) => void }) {
  switch (tab) {
    case 'overview': return <OverviewPage goTab={goTab} />;
    case 'meetings': return <MeetingsPage />;
    case 'incidents': return <IncidentsPage />;
    case 'claims': return <ClaimsPage />;
  }
}

/** The binder: section tabs on the leading edge (a segmented control on narrow screens) and the open page beside them. */
export default function Binder() {
  useReviewAtRest(review);
  const app = useApp();
  const { p } = useBinderTheme();
  const insets = useSafeAreaInsets();
  const compact = useCompactTabs();
  const [tab, setTab] = useState<TabId>(() => demoTab() ?? 'overview');

  if (app.loading) {
    return <View style={[styles.center, { backgroundColor: p.canvas }]}><ActivityIndicator accessibilityLabel="Opening your binder" color={p.accent} /></View>;
  }
  if (app.error) return <Screen><ErrorRecovery message={app.error} onReset={app.refresh} /></Screen>;
  if (!app.records.settings.setupDone || !app.activeChild) return <Screen><FirstRun onDone={app.refresh} /></Screen>;

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas, paddingTop: insets.top, paddingHorizontal: Math.max(insets.left, insets.right) }]}>
      {compact ? <SegmentTabs tab={tab} onChange={setTab} /> : null}
      <View style={styles.body}>
        {compact ? null : <TabColumn tab={tab} onChange={setTab} />}
        <View style={[styles.page, { backgroundColor: p.panel, borderColor: p.rule }, compact ? styles.pageCompact : styles.pageSide]}>
          <PunchHoles />
          <PageTurn id={tab}><CurrentPage tab={tab} goTab={setTab} /></PageTurn>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, flexDirection: 'row' },
  page: { flex: 1, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  pageSide: { borderTopStartRadius: 4, borderBottomStartRadius: 4, marginBottom: 0 },
  pageCompact: { borderStartWidth: 0, borderEndWidth: 0 },
});
