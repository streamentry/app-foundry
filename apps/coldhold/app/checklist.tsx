import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { deleteTick, saveItems, saveTick } from '../src/data/repository.ts';
import { dayChecklist, makeTick, progressText, STARTER_TASKS, PHASE_LABELS, type ChecklistTick, type TaskRow } from '../src/domain/checklist.ts';
import { formatClock } from '../src/domain/dates.ts';
import { newId } from '../src/domain/text.ts';
import { review } from '../src/review.ts';
import { useHold } from '../src/state/AppState';
import { Banner, Body, Button, Heading, Screen, SectionLabel } from '../src/ui/components';
import { Field } from '../src/ui/forms';
import { hapticSuccess } from '../src/ui/haptics.ts';
import { fonts, MIN_TARGET, space, tabular, useHoldTheme } from '../src/ui/theme.ts';

function TaskRowView({ row, onPress }: { row: TaskRow; onPress: () => void }) {
  const { p } = useHoldTheme();
  const done = row.tick !== null;
  const detail = row.tick ? `Done ${formatClock(row.tick.doneAt)} by ${row.tick.initials}` : 'Not done yet';
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${row.item.name}. ${detail}`}
      accessibilityState={{ checked: done }}
      accessibilityHint={done ? 'Double tap to mark as not done' : 'Double tap to tick off with your initials'}
      onPress={onPress}
      style={[styles.task, { backgroundColor: p.panel, borderColor: p.rule }]}
    >
      <View style={[styles.box, { borderColor: done ? p.ok : p.muted, backgroundColor: done ? p.ok : 'transparent' }]}>
        {done ? <Text style={[styles.tick, { color: p.panel }]}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: p.ink }]}>{row.item.name}</Text>
        <Text style={[styles.detail, tabular, { color: done ? p.ok : p.muted }]}>{detail}</Text>
      </View>
    </Pressable>
  );
}

export default function Checklist() {
  const { items, ticks, today } = useHold();
  const c = useChecklistActions();
  const sections = dayChecklist(items, ticks, today);
  return (
    <Screen footer={<Button kind="quiet" label="Edit tasks" onPress={() => router.push('/tasks')} />}>
      <Heading eyebrow={today} title="Daily checklist" note="Opening and closing tasks you define. Every task starts unticked again each day." />
      {c.error ? <Banner tone="error" text={c.error} onDismiss={() => c.setError(null)} /> : null}
      <Field label="Your initials" value={c.initials} onChangeText={c.setInitials} maxLength={4} autoCapitalize="characters" autoCorrect={false}
        help="Added to each task you tick." />
      {items.length === 0 ? (
        <View>
          <Body muted>No tasks yet. Add your own, or start from generic headings you can rename or remove.</Body>
          <Button label="Add starter tasks" onPress={() => void c.addStarters()} hint="Adds six editable generic opening and closing tasks" />
          <Button kind="quiet" label="Add tasks" hint="Adds your own tasks" onPress={() => router.push('/tasks')} />
        </View>
      ) : null}
      {sections.filter((s) => s.rows.length > 0).map((s) => (
        <View key={s.phase}>
          <SectionLabel right={<Text style={styles.progress}>{progressText(s)}</Text>}>{PHASE_LABELS[s.phase]}</SectionLabel>
          {s.rows.map((r) => <TaskRowView key={r.item.id} row={r} onPress={() => void c.toggle(r)} />)}
        </View>
      ))}
    </Screen>
  );
}

function useChecklistActions() {
  const { items, ticks, today, initials: saved, setInitials: saveInitials, refresh } = useHold();
  const [initials, setInitials] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const guard = async (task: () => Promise<void>, fallback: string) => {
    setError(null);
    try { await task(); } catch (e: unknown) { setError(e instanceof Error ? e.message : fallback); }
  };
  const untick = (row: TaskRow, tick: ChecklistTick) => Alert.alert(
    `Mark “${row.item.name}” as not done?`, `This removes the tick made at ${formatClock(tick.doneAt)} by ${tick.initials}.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Mark not done', style: 'destructive', onPress: () => void guard(async () => { await deleteTick(row.item.id, today); await refresh(); }, 'That tick could not be removed.') },
    ],
  );
  const toggle = (row: TaskRow) => guard(async () => {
    if (row.tick) { untick(row, row.tick); return; }
    const tick = makeTick({ id: newId('tick'), itemId: row.item.id, date: today, doneAt: Date.now(), initials });
    // Closing the shift: this tick finishes the last open closing task for today.
    const closing = dayChecklist(items, ticks, today).find((s) => s.phase === 'closing');
    const closesShift = row.item.phase === 'closing' && closing !== undefined && closing.rows.every((r) => r.item.id === row.item.id || r.tick !== null);
    await saveTick(tick);
    if (tick.initials !== saved) await saveInitials(tick.initials);
    hapticSuccess();
    if (closesShift) review.completed();
    await refresh();
  }, 'That task could not be ticked.');
  const addStarters = () => guard(async () => {
    await saveItems(STARTER_TASKS.map((t) => ({ id: newId('task'), name: t.name, phase: t.phase })));
    hapticSuccess();
    await refresh();
  }, 'The starter tasks could not be added.');
  return { initials, setInitials, error, setError, toggle, addStarters };
}

const styles = StyleSheet.create({
  task: { minHeight: MIN_TARGET + 16, flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderRadius: 12, padding: space.m, marginBottom: space.s },
  box: { width: 32, height: 32, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  progress: { fontFamily: fonts.body, fontSize: 15 },
  tick: { fontSize: 20, fontWeight: '800', lineHeight: 24 },
  name: { fontFamily: fonts.body, fontSize: 18, fontWeight: '600' },
  detail: { fontFamily: fonts.body, fontSize: 14, marginTop: 2 },
});
