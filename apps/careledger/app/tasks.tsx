import { useMemo } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toggleTask } from '../src/data/repository';
import { isOverdue, REPEAT_LABELS, sortTasks, type Task } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, EmptyState, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { space, tabular, useLedgerTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';
import { TaskRow } from '../src/ui/TaskRow';

export default function Tasks() {
  const { p } = useLedgerTheme();
  const insets = useSafeAreaInsets();
  const { records, today, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const sorted = useMemo(() => sortTasks(records.tasks), [records.tasks]);
  const open = sorted.filter((t) => !t.done).length;
  const share = sorted.length === 0 ? 0 : Math.round(((sorted.length - open) / sorted.length) * 100);
  const add = () => router.push('/task-form');
  const tick = (task: Task) => void run(async () => {
    await toggleTask(task.id, today);
    if (!task.done) hapticSuccess();
    await refresh();
    return null;
  });

  const header = (
    <View>
      <View accessible accessibilityLabel={`${open} open of ${sorted.length} tasks`} style={styles.summary}>
        <Text style={[tabular, styles.count, { color: p.ink }]}>{open}</Text>
        <Text style={[styles.cap, { color: p.muted }]}>{open === 1 ? 'task open' : 'tasks open'}</Text>
      </View>
      <View style={[styles.bar, { backgroundColor: p.well }]}><View style={[styles.fillBar, { backgroundColor: p.settled, width: `${share}%` }]} /></View>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      {sorted.length > 0 ? <SectionLabel icon="todo">Tasks</SectionLabel> : null}
    </View>
  );

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={sorted}
        keyExtractor={(t) => t.id}
        extraData={`${today}${busy}`}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon="todo" title="No tasks yet"><Button icon="add" label="Add task" accessibilityLabel="Add a task" onPress={add} /></EmptyState>}
        renderItem={({ item }) => (
          <TaskRow
            task={item}
            overdue={isOverdue(item, today)}
            repeatLabel={item.repeat === 'none' ? null : REPEAT_LABELS[item.repeat]}
            busy={busy}
            onToggle={() => tick(item)}
            onOpen={() => router.push({ pathname: '/task-form', params: { id: item.id } })}
          />
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l }}
      />
      {sorted.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Add task" accessibilityLabel="Add a task" onPress={add} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  summary: { flexDirection: 'row', alignItems: 'baseline', gap: space.s },
  count: { fontSize: 28, fontWeight: '700' },
  cap: { fontSize: 15 },
  bar: { height: 8, borderRadius: 4, marginTop: space.s, overflow: 'hidden' },
  fillBar: { height: 8, borderRadius: 4 },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
