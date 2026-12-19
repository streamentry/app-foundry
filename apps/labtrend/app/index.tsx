import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { demoRoute, demoTestId } from '../src/demo';
import { defaultTestId, recentResults, type Test } from '../src/domain/index.ts';
import { t } from '../src/i18n';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState, IconButton, Screen, SectionLabel } from '../src/ui/components';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { Chip } from '../src/ui/fields';
import { FirstRun } from '../src/ui/FirstRun';
import { HomeTrend } from '../src/ui/HomeTrend';
import { ResultRow } from '../src/ui/ResultRow';
import { TestChips } from '../src/ui/TestChips';
import { space, useLabTheme } from '../src/ui/theme';

const RECENT_LIMIT = 40;

export default function Home() {
  const app = useApp();
  const { p } = useLabTheme();
  const insets = useSafeAreaInsets();
  const [chosen, setChosen] = useState<string | null>(() => demoTestId());
  const routed = useRef(false);
  const { tests, results, events, records, person, sep } = app;
  const selectedId = tests.some((t) => t.id === chosen) ? chosen : defaultTestId(tests, results);
  const test: Test | undefined = tests.find((t) => t.id === selectedId);
  const recent = useMemo(() => recentResults(tests, results, RECENT_LIMIT), [tests, results]);
  const testResults = useMemo(() => results.filter((r) => r.testId === selectedId), [results, selectedId]);

  useEffect(() => {
    if (routed.current || app.loading) return;
    routed.current = true;
    const route = demoRoute();
    if (route) router.push(route);
  }, [app.loading]);

  if (app.loading) {
    return <View style={[styles.center, { backgroundColor: p.canvas }]}><ActivityIndicator accessibilityLabel={t.openingRecords} color={p.accent} /></View>;
  }
  if (app.error) return <Screen><ErrorRecovery message={app.error} onReset={app.refresh} /></Screen>;
  if (!records.settings.setupDone) return <Screen><FirstRun person={person} onDone={app.refresh} /></Screen>;

  const addResult = () => router.push(`/result-form?testId=${selectedId ?? ''}`);
  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]} numberOfLines={1}>{t.appName}</Text>
        <IconButton icon="document" label={t.summary} hint={t.summaryHint} onPress={() => router.push('/summary')} />
        <IconButton icon="medical" label={t.medications} onPress={() => router.push('/medications')} />
        <IconButton icon="settings" label={t.settings} onPress={() => router.push('/settings')} />
      </View>
      {records.persons.length > 1 ? (
        <View style={styles.people} accessibilityRole="radiogroup" accessibilityLabel={t.personGroup}>
          {records.persons.map((pr) => <Chip key={pr.id} icon="person" label={pr.name || t.me} on={pr.id === person?.id} onPress={() => void app.setActivePerson(pr.id)} />)}
        </View>
      ) : null}
      <TestChips tests={tests} results={results} selectedId={selectedId} onSelect={(id) => setChosen(id)} onAdd={() => router.push('/test-form')} />
      <View style={styles.gap} />
      {test && testResults.length > 0 ? <HomeTrend test={test} results={results} events={events} /> : null}
      {tests.length === 0 ? (
        <View style={styles.pad}>
          <EmptyState icon="chart" title={t.noTestsYet}><Button icon="add" label={t.addTest} accessibilityLabel={t.addFirstTestSpoken} onPress={() => router.push('/test-form')} /></EmptyState>
        </View>
      ) : null}
      {test && testResults.length === 0 ? (
        <View style={styles.pad}>
          <EmptyState icon="chart" title={t.noResultsYet}><Button icon="add" label={t.addResult} accessibilityLabel={t.addResultSpoken(test.name)} onPress={addResult} /></EmptyState>
        </View>
      ) : null}
      {recent.length > 0 ? <View style={styles.pad}><SectionLabel icon="history">{t.recentResults}</SectionLabel></View> : null}
    </View>
  );

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas, paddingTop: insets.top }]}>
      <FlashList
        data={recent}
        keyExtractor={(item) => item.view.result.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <View style={styles.pad}>
            <ResultRow test={item.test} view={item.view} sep={sep} onPress={() => router.push(`/result-form?id=${item.view.result.id}`)} />
          </View>
        )}
        contentContainerStyle={{ paddingBottom: space.l }}
      />
      {test && results.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label={t.addResult} accessibilityLabel={t.addResultSpoken(test.name)} onPress={addResult} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: 20, marginBottom: space.s },
  title: { flex: 1, fontSize: 28, fontWeight: '700' },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, paddingHorizontal: 20, marginBottom: space.s },
  pad: { paddingHorizontal: 20 },
  gap: { height: space.s },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
