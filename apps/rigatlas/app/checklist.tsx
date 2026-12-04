import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { deleteChecklistItem, resetChecklist, saveChecklistItems } from '../src/data/repository';
import { newId } from '../src/domain/rig';
import {
  checklistFor, checklistProgress, makeChecklistItem, MAX_CHECKLIST_ITEMS, nextPosition, SEASON_LABELS, SEASONS, starterItems,
  type ChecklistItem, type Season,
} from '../src/domain/records';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Field, HeaderLink, Screen, SectionLabel } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useAtlasTheme } from '../src/ui/theme';

export default function Checklist() {
  const { p } = useAtlasTheme();
  const params = useLocalSearchParams<{ rigId: string; season: string }>();
  const { rigs, checklist, refresh } = useRecords();
  const rig = rigs.find((r) => r.id === params.rigId);
  const season = (SEASONS as readonly string[]).includes(params.season) ? params.season as Season : null;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!rig || !season) {
    return (
      <Screen>
        <Body>This checklist is no longer in your records.</Body>
        <Button kind="quiet" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const items = checklistFor(checklist, rig.id, season);
  const { done, total } = checklistProgress(items);

  const run = async (task: () => Promise<void>) => {
    setError(null);
    try {
      await task();
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The checklist could not be saved.');
    }
  };

  const toggle = (item: ChecklistItem) => void run(() => saveChecklistItems([{ ...item, done: !item.done }]));
  const rename = (item: ChecklistItem, text: string) => {
    if (text.trim() === item.text) return;
    void run(() => saveChecklistItems([makeChecklistItem({ ...item, text })]));
  };
  const add = () => {
    if (!draft.trim()) return;
    if (items.length >= MAX_CHECKLIST_ITEMS) { setError(`A checklist can hold up to ${MAX_CHECKLIST_ITEMS} items.`); return; }
    void run(async () => {
      await saveChecklistItems([makeChecklistItem({ id: newId('chk'), rigId: rig.id, season, text: draft, done: false, position: nextPosition(items) })]);
      setDraft('');
    });
  };
  const addStarters = () => void run(() => saveChecklistItems(starterItems(rig.id, season, nextPosition(items), () => newId('chk'))));
  const remove = (item: ChecklistItem) => Alert.alert('Remove this item?', `"${item.text}" will be removed from your checklist.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => void run(() => deleteChecklistItem(item.id)) },
  ]);
  const reset = () => Alert.alert('Clear all ticks?', 'Every item stays on the list but is marked not done, ready for next season.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Clear ticks', style: 'destructive', onPress: () => void run(() => resetChecklist(rig.id, season)) },
  ]);

  return (
    <Screen>
      <Stack.Screen options={{
        title: SEASON_LABELS[season],
        headerRight: total ? () => <HeaderLink label={editing ? 'Done' : 'Edit'} a11yLabel={editing ? 'Finish editing' : 'Edit checklist items'} onPress={() => setEditing((v) => !v)} /> : undefined,
      }} />
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <View style={[styles.notice, { borderColor: p.soon, backgroundColor: p.statusTint }]}>
        <Text style={[styles.noticeTitle, { color: p.ink }]}>YOUR CHECKLIST</Text>
        <Text style={[styles.noticeText, { color: p.ink }]}>
          {`A list you write and edit for ${rig.name}. Any starter items are reminders, not a procedure — follow your RV's and equipment manuals.`}
        </Text>
      </View>

      {total === 0 ? (
        <>
          <Body muted>This checklist is empty. Start from a short list of common items and edit it to match your rig, or write your own below.</Body>
          <Button kind="quiet" label="Add editable starter items" onPress={addStarters} />
        </>
      ) : (
        <SectionLabel right={done ? <HeaderLink label="Clear ticks" onPress={reset} /> : undefined}>{`${done} of ${total} done`}</SectionLabel>
      )}

      {items.map((item) => editing ? (
        <View key={item.id} style={[styles.row, { borderColor: p.grid }]}>
          <TextInput
            accessibilityLabel="Checklist item"
            defaultValue={item.text}
            onEndEditing={(e) => rename(item, e.nativeEvent.text)}
            maxLength={120}
            style={[styles.editInput, { color: p.ink, borderColor: p.rule, backgroundColor: p.paper }]}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.text}`} onPress={() => remove(item)} style={styles.side}>
            <Text style={[styles.sideText, { color: p.overdue }]}>Remove</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          key={item.id}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.done }}
          accessibilityLabel={item.text}
          onPress={() => toggle(item)}
          style={[styles.row, { borderColor: p.grid }]}
        >
          <View style={[styles.box, { borderColor: item.done ? p.ok : p.ink, backgroundColor: item.done ? p.ok : 'transparent' }]}>
            {item.done ? <Text style={[styles.tick, { color: p.paper }]}>✓</Text> : null}
          </View>
          <Text style={[styles.itemText, { color: item.done ? p.muted : p.ink, textDecorationLine: item.done ? 'line-through' : 'none' }]}>{item.text}</Text>
          <Text style={[styles.state, { color: item.done ? p.ok : p.muted }]}>{item.done ? 'DONE' : ''}</Text>
        </Pressable>
      ))}

      <SectionLabel>Add an item</SectionLabel>
      <Field label="New item" value={draft} onChangeText={setDraft} placeholder="e.g. Check awning fabric" maxLength={120} onSubmitEditing={add} returnKeyType="done" />
      <Button kind="quiet" label="Add to checklist" onPress={add} disabled={!draft.trim()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  notice: { borderWidth: 1.5, borderRadius: 8, padding: space.m, marginBottom: space.l },
  noticeTitle: { fontFamily: fonts.display, fontSize: 13, fontWeight: '700', letterSpacing: 1.4 },
  noticeText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: MIN_TARGET + 8, paddingVertical: space.xs },
  box: { width: 26, height: 26, borderWidth: 2, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  tick: { fontSize: 16, fontWeight: '900' },
  itemText: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  state: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1 },
  editInput: { flex: 1, minHeight: MIN_TARGET, borderWidth: 1, borderRadius: 8, paddingHorizontal: space.m, fontSize: 16 },
  side: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center' },
  sideText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
});
