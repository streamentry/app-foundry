import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Banner, Button } from './components';
import { Field } from './forms';
import { fonts, MIN_TARGET, space, useHoldTheme } from './theme.ts';

export interface EditableRow { readonly id: string; readonly label: string }

function ReadRow({ row, onRename, onRemove }: { row: EditableRow; onRename: () => void; onRemove: () => void }) {
  const { p } = useHoldTheme();
  return (
    <View style={[styles.row, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text style={[styles.label, { color: p.ink }]}>{row.label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Rename ${row.label}`} style={styles.act} onPress={onRename}>
        <Text style={[styles.actText, { color: p.accent }]}>Rename</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${row.label}`} style={styles.act} onPress={onRemove}>
        <Text style={[styles.actText, { color: p.out }]}>Remove</Text>
      </Pressable>
    </View>
  );
}

/**
 * An editable list of short labels (corrective actions, checklist tasks): rename inline, delete with a
 * confirmation, and add at the bottom. The owner's wording is stored exactly as typed.
 */
export function ListEditor({ rows, addLabel, placeholder, max, onSave, onDelete, deleteMessage }: {
  rows: readonly EditableRow[];
  addLabel: string;
  placeholder: string;
  max: number;
  onSave: (id: string | null, label: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  deleteMessage: string;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [fresh, setFresh] = useState('');
  const [error, setError] = useState<string | null>(null);

  const guard = async (task: () => Promise<void>) => {
    setError(null);
    try { await task(); } catch (e: unknown) { setError(e instanceof Error ? e.message : 'That could not be saved.'); }
  };
  const saveEdit = (id: string) => guard(async () => { await onSave(id, draft); setEditing(null); });
  const add = () => guard(async () => { await onSave(null, fresh); setFresh(''); });
  const confirmDelete = (row: EditableRow) => Alert.alert(`Remove “${row.label}”?`, deleteMessage, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => void guard(() => onDelete(row.id)) },
  ]);

  return (
    <View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {rows.map((row) => (editing === row.id ? (
        <View key={row.id}>
          <Field label="Wording" value={draft} onChangeText={setDraft} maxLength={60} autoFocus />
          <Button label="Save wording" onPress={() => void saveEdit(row.id)} />
          <Button kind="quiet" label="Cancel" onPress={() => setEditing(null)} />
        </View>
      ) : (
        <ReadRow key={row.id} row={row} onRename={() => { setEditing(row.id); setDraft(row.label); }} onRemove={() => confirmDelete(row)} />
      )))}
      {rows.length < max ? (
        <View style={styles.add}>
          <Field label={addLabel} value={fresh} onChangeText={setFresh} placeholder={placeholder} maxLength={60} returnKeyType="done" onSubmitEditing={() => void add()} />
          <Button kind="quiet" label={addLabel} disabled={fresh.trim() === ''} onPress={() => void add()} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingStart: space.m, marginBottom: space.s },
  label: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
  act: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  actText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  add: { marginTop: space.m },
});
