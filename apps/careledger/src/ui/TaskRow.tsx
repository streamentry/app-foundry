import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { dateLabel, type Task } from '../domain/index.ts';
import { MIN_TARGET, space, tabular, useLedgerTheme } from './theme';

/** A task: a tick target on the leading edge, the title and due date, and the overdue word with its symbol. */
export function TaskRow({ task, overdue, repeatLabel, busy, onToggle, onOpen }: {
  task: Task; overdue: boolean; repeatLabel: string | null; busy: boolean; onToggle: () => void; onOpen: () => void;
}) {
  const { p } = useLedgerTheme();
  const sub = [task.done ? `Done ${task.doneOn ? dateLabel(task.doneOn) : ''}` : `Due ${dateLabel(task.dueDate)}`, repeatLabel].filter(Boolean).join(' - ');
  return (
    <View style={[styles.row, { borderBottomColor: p.rule }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={task.title}
        accessibilityState={{ checked: task.done, disabled: busy }}
        disabled={busy}
        onPress={onToggle}
        style={styles.tick}
      >
        <Icon name={task.done ? 'ok' : 'todo'} size={26} color={task.done ? p.settled : p.accent} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${task.title}, ${sub}`} accessibilityHint="Opens the task" onPress={onOpen} style={styles.main}>
        <Text style={[styles.title, { color: task.done ? p.muted : p.ink, textDecorationLine: task.done ? 'line-through' : 'none' }]}>{task.title}</Text>
        <Text style={[tabular, styles.sub, { color: p.muted }]}>{sub}</Text>
        {overdue ? (
          <View style={styles.flag}>
            <Icon name="overdue" size={14} color={p.question} weight="bold" />
            <Text style={[styles.flagText, { color: p.question }]}>Overdue</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  tick: { width: Math.max(MIN_TARGET, 48), minHeight: 64, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, minHeight: 64, justifyContent: 'center', paddingVertical: space.s },
  title: { fontSize: 17, fontWeight: '600' },
  sub: { fontSize: 14, marginTop: 1 },
  flag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  flagText: { fontSize: 13, fontWeight: '700' },
});
