import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { filterProjects, type ProjectFilter, type ProjectSummary } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import {
  Banner,
  Body,
  Button,
  Choice,
  Field,
  HeaderLink,
  PageHeader,
  SectionLabel,
} from '../src/ui/components';
import { ListScreen } from '../src/ui/ListScreen';
import { ProjectCard } from '../src/ui/ProjectCard';
import { fonts, MIN_TARGET, space, useSlipTheme } from '../src/ui/theme';

const PROJECT_FILTERS: readonly ProjectFilter[] = ['all', 'pending', 'changed'];
const FILTER_LABELS: Readonly<Record<ProjectFilter, string>> = {
  all: 'All',
  pending: 'Pending COs',
  changed: 'Changed',
};

function Empty() {
  const { p } = useSlipTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>
        Add a project with its original contract amount.
      </Text>
      <Body muted>
        Then write each change as a numbered slip: what changed, the line items, and whether the
        client approved. ChangeSlip keeps the revised contract sum current from the approved slips.
        Your records stay on this device, with no account.
      </Body>
    </View>
  );
}

export default function Home() {
  const { p } = useSlipTheme();
  const { loading, error, summaries, today } = useRecords();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ProjectFilter>('all');
  const [panelOpen, setPanelOpen] = useState(false);
  const filtered = useMemo(
    () => filterProjects(summaries, query, filter),
    [summaries, query, filter],
  );
  const filtering = filter !== 'all' || query.trim().length > 0;

  const newChangeOrder = () => {
    if (summaries.length === 0) router.push('/project-form');
    else if (summaries.length === 1 && summaries[0])
      router.push({ pathname: '/co-form', params: { projectId: summaries[0].project.id } });
    else router.push('/pick-project');
  };
  const clearFilters = () => {
    setQuery('');
    setFilter('all');
    setPanelOpen(false);
  };

  const header = (
    <View>
      <PageHeader
        reference={`CHANGESLIP · ${today}`}
        title="Contract sums"
        note="The revised sum for each project, and the change orders still waiting for a yes."
        right={
          <View style={styles.headerActions}>
            {summaries.length > 0 ? (
              <HeaderLink
                label={panelOpen ? 'Close' : filtering ? 'Filtered' : 'Search'}
                active={panelOpen || filtering}
                accessibilityLabel={
                  panelOpen
                    ? 'Close search and filters'
                    : filtering
                      ? 'Search and filter projects, filters active'
                      : 'Search and filter projects'
                }
                onPress={() => {
                  if (panelOpen) {
                    setQuery('');
                    setPanelOpen(false);
                  } else {
                    setPanelOpen(true);
                  }
                }}
              />
            ) : null}
            <HeaderLink label="Settings" onPress={() => router.push('/settings')} />
          </View>
        }
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? (
        <ActivityIndicator accessibilityLabel="Loading projects" color={p.accent} />
      ) : null}
      {!loading && !error && summaries.length === 0 ? <Empty /> : null}
      {!loading && !error && summaries.length > 0 && panelOpen ? (
        <View style={[styles.filterPanel, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <Field
            label="Search projects"
            value={query}
            onChangeText={setQuery}
            placeholder="Name, client, address or note"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            maxLength={80}
          />
          <Choice<ProjectFilter>
            label="Show"
            options={PROJECT_FILTERS}
            value={filter}
            onChange={setFilter}
            labels={FILTER_LABELS}
          />
          <View style={styles.metaRow}>
            <Text accessibilityLiveRegion="polite" style={[styles.count, { color: p.muted }]}>
              {filtering
                ? `Showing ${filtered.length} of ${summaries.length} ${summaries.length === 1 ? 'project' : 'projects'}`
                : `${summaries.length} ${summaries.length === 1 ? 'project' : 'projects'}`}
            </Text>
            {filtering ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search and filters"
                onPress={clearFilters}
                style={styles.clear}
              >
                <Text style={[styles.clearText, { color: p.accent }]}>Clear</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
      {summaries.length > 0 ? (
        <SectionLabel
          right={<HeaderLink label="Add project" onPress={() => router.push('/project-form')} />}
        >
          Projects
        </SectionLabel>
      ) : null}
    </View>
  );

  return (
    <ListScreen<ProjectSummary>
      data={filtered}
      keyExtractor={(s) => s.project.id}
      header={header}
      empty={
        !loading && !error && summaries.length > 0 && filtering && filtered.length === 0 ? (
          <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
            <Text style={[styles.emptyTitle, { color: p.ink }]}>No matching projects</Text>
            <Body muted>Try another project name, client, address or note.</Body>
            <Button kind="quiet" label="Clear search" onPress={clearFilters} />
          </View>
        ) : undefined
      }
      renderItem={(s) => (
        <ProjectCard
          summary={s}
          onPress={() => router.push({ pathname: '/project/[id]', params: { id: s.project.id } })}
        />
      )}
      footer={
        <Button
          label={summaries.length ? 'New change order' : 'Add your first project'}
          onPress={newChangeOrder}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  filterPanel: { borderWidth: 1, borderRadius: 2, padding: space.l, marginBottom: space.l },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s,
  },
  count: { flex: 1, fontFamily: fonts.body, fontSize: 14 },
  clear: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.s },
  clearText: { fontFamily: fonts.heading, fontSize: 15, fontWeight: '700' },
  empty: { borderWidth: 1, borderRadius: 2, padding: space.xl, marginBottom: space.l },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    marginBottom: space.s,
  },
});
