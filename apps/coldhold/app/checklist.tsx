import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { Icon } from '@foundry/icons';
import { deleteTick, saveItems, saveTick } from '../src/data/repository.ts';
import { dayChecklist, makeTick, PHASE_KEYS, STARTER_TASKS, type ChecklistTick, type PhaseSection, type TaskRow } from '../src/domain/checklist.ts';
import { newId } from '../src/domain/text.ts';
import { errorText, t, type MessageKey } from '../src/i18n';
import { review } from '../src/review.ts';
import { useHold } from '../src/state/AppState';
import { Banner, Button, EmptyState, IconButton, SectionLabel } from '../src/ui/components';
import { clock, dayLong } from '../src/ui/format.ts';
import { hapticSuccess } from '../src/ui/haptics.ts';
import { InitialsBar } from '../src/ui/record/InitialsBar';
import { useInitials } from '../src/ui/record/useInitials.ts';
import { Group } from '../src/ui/rows';
import { Screen } from '../src/ui/Screen';
import { fonts, space, tabular, useHoldTheme } from '../src/ui/theme.ts';
import { Text } from '../src/ui/Text';

function TaskLine({ row, index, onPress }: { row: TaskRow; index: string; onPress: () => void }) {
  const { p } = useHoldTheme();
  const { item, tick } = row;
  const detail = tick ? `${clock(tick.doneAt)} · ${tick.initials}` : null;
  return (
    <Pressable
      testID={`task-${index}`}
      accessibilityRole="checkbox"
      accessibilityLabel={detail ? `${item.name}, ${detail}` : item.name}
      accessibilityState={{ checked: tick !== null }}
      onPress={onPress}
      style={({ pressed }) => [styles.task, { backgroundColor: pressed ? p.well : 'transparent' }]}
    >
      <Icon name={tick ? 'done' : 'todo'} size={28} color={tick ? p.ok : p.muted} />
      <View style={styles.words}>
        <Text style={[styles.name, { color: tick ? p.muted : p.ink }]}>{item.name}</Text>
        {detail ? <Text style={[styles.detail, tabular, { color: p.ok }]}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

function Phase({ section, onToggle }: { section: PhaseSection; onToggle: (row: TaskRow) => void }) {
  const { p } = useHoldTheme();
  const { phase, rows, done } = section;
  return (
    <View>
      <SectionLabel icon={{ ink: p.accent, soft: p.coldSoft, icon: phase === 'opening' ? 'sunrise' : 'sunset' }} right={`${done}/${rows.length}`}>{t(PHASE_KEYS[phase])}</SectionLabel>
      <Group>{rows.map((r, i) => <TaskLine key={r.item.id} row={r} index={`${phase}-${i}`} onPress={() => onToggle(r)} />)}</Group>
    </View>
  );
}

export default function Checklist() {
  const { p } = useHoldTheme();
  const { items, ticks, today, staff } = useHold();
  const c = useChecklistActions();
  const sections = dayChecklist(items, ticks, today).filter((s) => s.rows.length > 0);
  const empty = items.length === 0;
  return (
    <Screen testID="checklist" footer={empty ? (
      <>
        <Button testID="add-starters" icon="add" label={t('checklist.addStarters')} onPress={() => void c.addStarters()} />
        <Button testID="own-tasks" kind="quiet" icon="edit" label={t('checklist.ownTasks')} onPress={() => router.push('/tasks')} />
      </>
    ) : (
      <View>
        {c.error ? <Banner tone="error" text={c.error} onDismiss={() => c.setError(null)} /> : null}
        <InitialsBar field={c.initials} staff={staff} />
      </View>
    )}>
      <Stack.Screen options={{ headerRight: empty ? undefined : () => <IconButton testID="edit-tasks" icon="edit" label={t('nav.editTasks')} onPress={() => router.push('/tasks')} /> }} />
      {empty ? <EmptyState look={{ ink: p.accent, soft: p.coldSoft, icon: 'list' }} title={t('checklist.empty')} body={t('checklist.emptyBody')} /> : <Text style={[styles.date, { color: p.muted }]}>{dayLong(today)}</Text>}
      {empty && c.error ? <Banner tone="error" text={c.error} onDismiss={() => c.setError(null)} /> : null}
      {sections.map((s) => <Phase key={s.phase} section={s} onToggle={(r) => void c.toggle(r)} />)}
    </Screen>
  );
}

function useChecklistActions() {
  const { items, ticks, today, refresh } = useHold();
  const initials = useInitials();
  const [error, setError] = useState<string | null>(null);
  const guard = async (task: () => Promise<void>, fallback: MessageKey) => {
    setError(null);
    try { await task(); } catch (e: unknown) { setError(errorText(e, fallback)); }
  };
  const untick = (row: TaskRow, tick: ChecklistTick) => Alert.alert(
    t('task.untickTitle', { name: row.item.name }), `${clock(tick.doneAt)} · ${tick.initials}`,
    [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('task.untick'), style: 'destructive', onPress: () => void guard(async () => { await deleteTick(row.item.id, today); await refresh(); }, 'err.generic') },
    ],
  );
  const toggle = (row: TaskRow) => guard(async () => {
    if (row.tick) { untick(row, row.tick); return; }
    if (!initials.check()) return;
    const tick = makeTick({ id: newId('tick'), itemId: row.item.id, date: today, doneAt: Date.now(), initials: initials.value });
    // Closing the shift: this tick finishes the last open closing task for today.
    const closing = dayChecklist(items, ticks, today).find((s) => s.phase === 'closing');
    const closesShift = row.item.phase === 'closing' && closing !== undefined && closing.rows.every((r) => r.item.id === row.item.id || r.tick !== null);
    await saveTick(tick);
    await initials.remember(tick.initials);
    hapticSuccess();
    if (closesShift) review.completed();
    await refresh();
  }, 'err.generic');
  const addStarters = () => guard(async () => {
    await saveItems(STARTER_TASKS.map((s) => ({ id: newId('task'), name: t(s.key), phase: s.phase })));
    hapticSuccess();
    await refresh();
  }, 'err.generic');
  return { initials, error, setError, toggle, addStarters };
}

const styles = StyleSheet.create({
  date: { fontFamily: fonts.body, fontSize: 17, lineHeight: 23, fontWeight: '600', marginBottom: -space.m },
  task: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l, paddingVertical: space.m },
  words: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.body, fontSize: 17, lineHeight: 23, fontWeight: '500' },
  detail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, fontWeight: '600' },
});
