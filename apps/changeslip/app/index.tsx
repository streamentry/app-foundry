import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { ProjectSummary } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, HeaderLink, PageHeader, SectionLabel } from '../src/ui/components';
import { ListScreen } from '../src/ui/ListScreen';
import { ProjectCard } from '../src/ui/ProjectCard';
import { fonts, space, useSlipTheme } from '../src/ui/theme';

function Empty() {
  const { p } = useSlipTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>Add a project with its original contract amount.</Text>
      <Body muted>
        Then write each change as a numbered slip: what changed, the line items, and whether the client approved. ChangeSlip
        keeps the revised contract sum current from the approved slips. Everything stays on this device, with no account.
      </Body>
    </View>
  );
}

export default function Home() {
  const { p } = useSlipTheme();
  const { loading, error, summaries, today } = useRecords();

  const newChangeOrder = () => {
    if (summaries.length === 0) router.push('/project-form');
    else if (summaries.length === 1 && summaries[0]) router.push({ pathname: '/co-form', params: { projectId: summaries[0].project.id } });
    else router.push('/pick-project');
  };

  const header = (
    <View>
      <PageHeader
        reference={`CHANGESLIP · ${today}`}
        title="Contract sums"
        note="The revised sum for each project, and the change orders still waiting for a yes."
        right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading projects" color={p.accent} /> : null}
      {!loading && summaries.length === 0 ? <Empty /> : null}
      {summaries.length > 0 ? (
        <SectionLabel right={<HeaderLink label="Add project" onPress={() => router.push('/project-form')} />}>Projects</SectionLabel>
      ) : null}
    </View>
  );

  return (
    <ListScreen<ProjectSummary>
      data={summaries}
      keyExtractor={(s) => s.project.id}
      header={header}
      renderItem={(s) => <ProjectCard summary={s} onPress={() => router.push({ pathname: '/project/[id]', params: { id: s.project.id } })} />}
      footer={<Button label={summaries.length ? 'New change order' : 'Add your first project'} onPress={newChangeOrder} />}
    />
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1, borderRadius: 2, padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 28, fontWeight: '800', marginBottom: space.s },
});
