import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { JobSummary } from '../src/domain/drying';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Column, FOOTER_SPACE, HeaderLink, ScreenFooter, SectionLabel, TitleBlock } from '../src/ui/components';
import { JobCard } from '../src/ui/JobCard';
import { fonts, space, useDryTheme } from '../src/ui/theme';

type Item =
  | { readonly kind: 'title' }
  | { readonly kind: 'error'; readonly text: string }
  | { readonly kind: 'empty' }
  | { readonly kind: 'section'; readonly label: string }
  | { readonly kind: 'job'; readonly summary: JobSummary };

function buildItems(summaries: readonly JobSummary[], error: string | null): readonly Item[] {
  const active = summaries.filter((s) => s.job.closedOn === null);
  const closed = summaries.filter((s) => s.job.closedOn !== null);
  const items: Item[] = [{ kind: 'title' }];
  if (error) items.push({ kind: 'error', text: error });
  if (summaries.length === 0) items.push({ kind: 'empty' });
  if (active.length > 0) items.push({ kind: 'section', label: 'Active' }, ...active.map((summary) => ({ kind: 'job' as const, summary })));
  if (closed.length > 0) items.push({ kind: 'section', label: 'Closed' }, ...closed.map((summary) => ({ kind: 'job' as const, summary })));
  return items;
}

function Empty() {
  const { p } = useDryTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>Start a job</Text>
      <Body muted>
        Add the loss address and date, then mark each moisture point with its dry goal. Take readings every day and
        watch each point fall toward its goal.
      </Body>
    </View>
  );
}

export default function Home() {
  const { loading, error, summaries, today } = useRecords();
  const insets = useSafeAreaInsets();
  const items = buildItems(summaries, error);

  const render = ({ item }: { item: Item }) => {
    switch (item.kind) {
      case 'title':
        return (
          <TitleBlock
            eyebrow={today}
            title="Drying jobs"
            note="Which jobs still have points above their dry goal today."
            right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
          />
        );
      case 'error': return <Banner tone="error" text={item.text} />;
      case 'empty': return <Empty />;
      case 'section': return <SectionLabel>{item.label}</SectionLabel>;
      case 'job': return <JobCard summary={item.summary} onPress={() => router.push({ pathname: '/job/[id]', params: { id: item.summary.job.id } })} />;
    }
  };

  return (
    <View style={styles.flex}>
      {loading ? <ActivityIndicator accessibilityLabel="Loading jobs" style={styles.loading} /> : (
        <FlashList
          data={items}
          renderItem={({ item }) => <Column>{render({ item })}</Column>}
          keyExtractor={(item) => (item.kind === 'job' ? item.summary.job.id : item.kind === 'section' ? `s-${item.label}` : item.kind)}
          getItemType={(item) => item.kind}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + space.l, paddingBottom: FOOTER_SPACE + insets.bottom }}
          keyboardShouldPersistTaps="handled"
        />
      )}
      <ScreenFooter footer={<Button label={summaries.length ? 'Start a job' : 'Start your first job'} onPress={() => router.push('/job-form')} />} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { marginTop: 120 },
  empty: { borderWidth: 1, borderRadius: 14, padding: space.l, marginTop: space.s },
  emptyTitle: { fontFamily: fonts.display, fontSize: 24, fontWeight: '800', marginBottom: space.s },
});
