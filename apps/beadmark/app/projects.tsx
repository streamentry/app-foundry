import { useMemo } from 'react';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { plural, ticketStats, type Project } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Button, EmptyCard, PanelHeader, ScreenFrame, useListStyle } from '../src/ui/components';
import { fonts, MIN_TARGET, space, tabular, useBeadTheme } from '../src/ui/theme';

function ProjectRow({ project, tickets, rejectPercent, onPress }: { project: Project; tickets: number; rejectPercent: number | null; onPress: () => void }) {
  const { p } = useBeadTheme();
  const rate = rejectPercent === null ? 'No tickets yet' : `${rejectPercent}% rejected`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${project.name}. ${plural(tickets, 'ticket', 'tickets')}. ${rate}.`}
      accessibilityHint="Opens the project"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <View style={styles.main} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.name, { color: p.ink }]}>{project.name}</Text>
        <Text style={[styles.meta, tabular, { color: p.muted }]}>{plural(tickets, 'ticket', 'tickets')} · {rate}</Text>
      </View>
    </Pressable>
  );
}

export default function Projects() {
  const { data } = useRecords();
  const listStyle = useListStyle(true);
  const rows = useMemo(() => data.projects.map((project) => {
    const stats = ticketStats(data.tickets.filter((t) => t.projectId === project.id));
    return { project, tickets: stats.total, rejectPercent: stats.rejectPercent };
  }), [data.projects, data.tickets]);
  return (
    <ScreenFrame footer={<Button label="Add a project" onPress={() => router.push('/project-form')} />}>
      <FlashList
        data={rows}
        keyExtractor={(r) => r.project.id}
        contentContainerStyle={listStyle}
        ListHeaderComponent={<PanelHeader reference={`BEADMARK · ${plural(rows.length, 'PROJECT', 'PROJECTS')}`} title="Projects" note="Each ticket belongs to one project. Open a project for its tickets, reject rate and CSV export." />}
        ListEmptyComponent={<EmptyCard title="No projects yet." text="Add a project, then log inspections against it." />}
        renderItem={({ item }) => (
          <ProjectRow project={item.project} tickets={item.tickets} rejectPercent={item.rejectPercent}
            onPress={() => router.push({ pathname: '/project/[id]', params: { id: item.project.id } })} />
        )}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  row: { borderWidth: 1, padding: space.l, marginBottom: space.m, minHeight: MIN_TARGET },
  main: { gap: 2 },
  name: { fontFamily: fonts.stamp, fontSize: 24, fontWeight: '900', letterSpacing: 0.5 },
  meta: { fontFamily: fonts.body, fontSize: 15 },
});
