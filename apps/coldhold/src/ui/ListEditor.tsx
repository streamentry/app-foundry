import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { errorText, t } from '../i18n';
import { Banner, IconButton } from './components';
import { Group } from './rows';
import { fonts, MIN_TARGET, space, useHoldTheme } from './theme.ts';
import { Text, TextInput } from './Text';

export interface EditableRow { readonly id: string; readonly label: string }

function Entry({ value, onChange, onSubmit, label, autoFocus = false, testID }: {
  value: string; onChange: (v: string) => void; onSubmit: () => void; label: string; autoFocus?: boolean; testID: string;
}) {
  const { p } = useHoldTheme();
  return (
    <TextInput testID={testID} accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={label} placeholderTextColor={p.muted}
      maxLength={60} autoFocus={autoFocus} returnKeyType="done" submitBehavior="submit" onSubmitEditing={onSubmit} style={[styles.input, { color: p.ink }]} />
  );
}

/**
 * An editable list of short labels (corrective actions, checklist tasks): rename in place, delete with a
 * confirmation, and add in the last row. The owner's wording is stored exactly as typed.
 */
export function ListEditor({ rows, addLabel, max, onSave, onDelete, deleteMessage, testID }: {
  rows: readonly EditableRow[];
  addLabel: string;
  max: number;
  onSave: (id: string | null, label: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  deleteMessage: string;
  testID: string;
}) {
  const { p } = useHoldTheme();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [fresh, setFresh] = useState('');
  const [error, setError] = useState<string | null>(null);

  const busy = useRef(false);

  /** One change at a time, so a second tap while the first is being saved does not add the row twice. */
  const guard = async (task: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try { await task(); } catch (e: unknown) { setError(errorText(e, 'err.generic')); } finally { busy.current = false; }
  };
  const saveEdit = (id: string) => void guard(async () => { await onSave(id, draft); setEditing(null); });
  const add = () => { if (fresh.trim() !== '') void guard(async () => { await onSave(null, fresh); setFresh(''); }); };
  const confirmDelete = (row: EditableRow) => Alert.alert(t('list.removeTitle', { label: row.label }), deleteMessage, [
    { text: t('common.cancel'), style: 'cancel' },
    { text: t('common.delete'), style: 'destructive', onPress: () => void guard(() => onDelete(row.id)) },
  ]);

  return (
    <View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Group plain>
        {rows.map((row, i) => (editing === row.id ? (
          <View key={row.id} style={styles.row}>
            <Entry testID={`${testID}-draft`} autoFocus value={draft} onChange={setDraft} onSubmit={() => saveEdit(row.id)} label={t('list.rename', { label: row.label })} />
            <IconButton testID={`${testID}-save`} icon="save" label={t('common.save')} onPress={() => saveEdit(row.id)} />
            <IconButton icon="close" tone="muted" label={t('common.cancel')} onPress={() => setEditing(null)} />
          </View>
        ) : (
          <View key={row.id} style={styles.row}>
            <Text style={[styles.label, { color: p.ink }]}>{row.label}</Text>
            <IconButton testID={`${testID}-edit-${i}`} icon="edit" label={t('list.rename', { label: row.label })} onPress={() => { setEditing(row.id); setDraft(row.label); }} />
            <IconButton testID={`${testID}-delete-${i}`} icon="delete" tone="danger" label={t('list.remove', { label: row.label })} onPress={() => confirmDelete(row)} />
          </View>
        )))}
        {rows.length < max ? (
          <View style={styles.row}>
            <Entry testID={`${testID}-new`} value={fresh} onChange={setFresh} onSubmit={add} label={addLabel} />
            <IconButton testID={`${testID}-add`} icon="addCircle" label={addLabel} disabled={fresh.trim() === ''} onPress={add} />
          </View>
        ) : null}
      </Group>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingStart: space.l, paddingEnd: space.xs },
  label: { flex: 1, fontFamily: fonts.body, fontSize: 17, lineHeight: 23, paddingVertical: space.s },
  input: { flex: 1, minHeight: MIN_TARGET, fontFamily: fonts.body, fontSize: 17 },
});
