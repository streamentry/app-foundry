import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { orderedChecklist, type Area, type Task } from '../domain/index.ts';
import { Button, IconButton } from './controls';
import { EmptyState, SectionLabel } from './layout';
import { fonts, space, useSweepTheme } from './theme';
import { areaIcon, GlyphTile } from './visuals';

const edit = (params: Record<string, string>) => router.push({ pathname: '/checklist-form', params });

/** The site's checklist: areas with pictograms, tasks beneath, edit and add controls. */
export function ChecklistView({ siteId, areas, tasks }: { siteId: string; areas: readonly Area[]; tasks: readonly Task[] }) {
  const { p } = useSweepTheme();
  const groups = orderedChecklist(siteId, areas, tasks);
  const addArea = <IconButton icon="add" label="Add area" onPress={() => edit({ kind: 'area', siteId })} />;
  if (groups.length === 0) {
    return (
      <>
        <SectionLabel icon="list">Checklist</SectionLabel>
        <EmptyState icon="list" title="No tasks yet">
          <Button label="Add task" icon="add" accessibilityLabel="Add the first task" onPress={() => edit({ kind: 'task', siteId })} />
        </EmptyState>
      </>
    );
  }
  return (
    <>
      <SectionLabel icon="list" right={addArea}>Checklist</SectionLabel>
      {groups.map(({ area, tasks: list }) => (
        <View key={area.id} style={styles.group}>
          <View style={styles.header}>
            <GlyphTile icon={areaIcon(area.name)} size={40} />
            <Text accessibilityRole="header" style={[styles.areaName, { color: p.ink }]}>{area.name}</Text>
            <IconButton icon="edit" well={false} label={`Edit area ${area.name}`} onPress={() => edit({ kind: 'area', siteId, id: area.id })} />
            <IconButton icon="add" label={`Add task to ${area.name}`} onPress={() => edit({ kind: 'task', siteId, areaId: area.id })} />
          </View>
          {list.length === 0 ? <Text style={[styles.empty, { color: p.muted }]}>No tasks in this area</Text> : null}
          {list.map((t) => (
            <View key={t.id} style={[styles.task, { borderBottomColor: p.rule }]}>
              <Icon name="todo" size={18} color={p.muted} />
              <Text style={[styles.taskName, { color: p.ink }]}>{t.name}</Text>
              <IconButton icon="edit" well={false} label={`Edit task ${t.name}`} onPress={() => edit({ kind: 'task', siteId, areaId: area.id, id: t.id })} />
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: space.l },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.xs },
  areaName: { flex: 1, fontFamily: fonts.heading, fontSize: 18, fontWeight: '700' },
  task: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth },
  taskName: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  empty: { fontFamily: fonts.body, fontSize: 14, marginStart: 52, marginBottom: space.s },
});
