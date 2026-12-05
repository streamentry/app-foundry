import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { deleteCheckItem, resetChecklist, saveCheckItems } from '../data/repository';
import {
  canAddCheckItems, makeCheckItem, MAX_CHECK_ITEMS, MAX_CHECK_TEXT, moved, newId, nextPosition, sortChecklist,
  starterItems, toggled, type ChecklistItem, type Vessel,
} from '../domain';
import { errorText, useRecords } from '../state/AppState';
import { confirmDestructive } from '../ui/prompts';
import { Banner, Body, Button, EmptyState, Field, IconButton } from '../ui/components';
import { MIN_TARGET, soundingText, space, useChartTheme } from '../ui/theme';

function CheckRow({ item, editing, onToggle, onMove, onDelete }: {
  item: ChecklistItem; editing: boolean; onToggle: () => void; onMove: (d: -1 | 1) => void; onDelete: () => void;
}) {
  const { p } = useChartTheme();
  const done = item.doneOn !== null;
  return (
    <View style={[styles.row, { borderBottomColor: p.rule }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={item.text}
        accessibilityHint={done ? `Ticked ${item.doneOn}. Double-tap to untick.` : 'Double-tap to tick'}
        accessibilityActions={[{ name: 'moveUp', label: 'Move up' }, { name: 'moveDown', label: 'Move down' }]}
        onAccessibilityAction={(e) => onMove(e.nativeEvent.actionName === 'moveUp' ? -1 : 1)}
        onPress={onToggle}
        style={styles.check}
      >
        <View style={[styles.box, { borderColor: p.ink, backgroundColor: done ? p.ink : p.paper }]}>
          {done ? <Icon name="save" size={16} color={p.canvas} weight="bold" /> : null}
        </View>
        <View style={styles.flex}>
          <Text style={[styles.text, { color: done ? p.muted : p.ink, textDecorationLine: done ? 'line-through' : 'none' }]}>{item.text}</Text>
          {done ? <Text style={[styles.when, { color: p.muted }]}>{`ticked ${item.doneOn}`}</Text> : null}
        </View>
      </Pressable>
      {editing ? (
        <View style={styles.tools}>
          <IconButton icon="chevronUp" ruled={false} label={`Move ${item.text} up`} onPress={() => onMove(-1)} />
          <IconButton icon="chevronDown" ruled={false} label={`Move ${item.text} down`} onPress={() => onMove(1)} />
          <IconButton icon="delete" ruled={false} tone="danger" label={`Delete ${item.text}`} onPress={onDelete} />
        </View>
      ) : null}
    </View>
  );
}

export function LaunchPrep({ vessel }: { vessel: Vessel }) {
  const { p } = useChartTheme();
  const { records, refresh, today } = useRecords();
  const list = sortChecklist(records.checklist.filter((c) => c.vesselId === vessel.id));
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = list.filter((c) => c.doneOn !== null).length;

  const run = async (task: () => Promise<void>, fallback: string) => {
    setError(null);
    try { await task(); await refresh(); } catch (e: unknown) { setError(errorText(e, fallback)); }
  };

  const add = () => run(async () => {
    if (!canAddCheckItems(list.length, 1)) throw new RangeError(`A list can hold ${MAX_CHECK_ITEMS} lines.`);
    const item = makeCheckItem({ id: newId('chk'), vesselId: vessel.id, text: draft, position: nextPosition(list), doneOn: null });
    await saveCheckItems([item]);
    setDraft('');
  }, 'That line could not be added.');

  const remove = async (item: ChecklistItem) => {
    if (await confirmDestructive('Delete this line?', `"${item.text}" will be removed from your list.`, 'Delete')) {
      await run(() => deleteCheckItem(item.id), 'That line could not be deleted.');
    }
  };

  const newSeason = async () => {
    const ok = await confirmDestructive(
      'Start a new season?',
      `All ${done} ticks on ${vessel.name}'s list will be cleared. The lines themselves stay.`,
      'Clear ticks',
    );
    if (ok) await run(() => resetChecklist(vessel.id, today), 'The list could not be reset.');
  };

  return (
    <>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <View style={styles.summary}>
        <Icon name="list" size={24} color={p.accent} />
        <Text style={[styles.count, { color: p.ink }]}>{`${done} / ${list.length}`}</Text>
        <Text style={[styles.when, { color: p.muted }]}>{`ticked · list started ${vessel.checklistStarted}`}</Text>
      </View>
      <Body muted>Your own list. HullLedger doesn't check or approve it.</Body>

      {list.length === 0 ? (
        <EmptyState icon="list" title="No lines yet.">
          <Button icon="add" label="Starter lines" accessibilityLabel="Add generic starter lines" hint="Generic prompts you can edit or delete" onPress={() => void run(
            () => saveCheckItems(starterItems(vessel.id, list, () => newId('chk'))), 'The starter lines could not be added.',
          )} />
        </EmptyState>
      ) : null}

      {list.map((item) => (
        <CheckRow
          key={item.id}
          item={item}
          editing={editing}
          onToggle={() => void run(() => saveCheckItems([toggled(item, today)]), 'That line could not be updated.')}
          onMove={(d) => void run(() => saveCheckItems(moved(list, item.id, d)), 'The list could not be reordered.')}
          onDelete={() => void remove(item)}
        />
      ))}

      <View style={styles.addRow}>
        <View style={styles.flex}>
          <Field label="Add a line" value={draft} onChangeText={setDraft} placeholder="e.g. Fit new impeller before launch" maxLength={MAX_CHECK_TEXT} returnKeyType="done" onSubmitEditing={() => { if (draft.trim()) void add(); }} />
        </View>
      </View>
      <Button kind="quiet" icon="add" label="Add line" disabled={!draft.trim()} onPress={() => void add()} />
      {list.length > 0 ? (
        <>
          <Button kind="quiet" icon={editing ? 'save' : 'edit'} label={editing ? 'Done' : 'Edit list'} accessibilityLabel={editing ? 'Done editing' : 'Reorder or delete lines'} onPress={() => setEditing((e) => !e)} />
          <Button kind="danger" icon="restore" label="New season" accessibilityLabel="Start a new season and clear ticks" disabled={done === 0} onPress={() => void newSeason()} />
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.s, flexWrap: 'wrap' },
  count: { ...soundingText, fontSize: 34, fontWeight: '600' },
  row: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.xs },
  check: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: MIN_TARGET + 4 },
  box: { width: 26, height: 26, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 17, lineHeight: 23 },
  when: { fontSize: 13, lineHeight: 18 },
  tools: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.s },
  addRow: { flexDirection: 'row', marginTop: space.l },
});
