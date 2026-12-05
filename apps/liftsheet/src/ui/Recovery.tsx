import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { resetDatabaseFile } from '../data/repository';
import { shareDatabaseCopy } from '../services/files';
import { Banner, Button } from './components';
import { space } from './theme';

const confirm = (title: string, message: string, action: string) => new Promise<boolean>((resolve) => Alert.alert(
  title, message,
  [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));

/** An unreadable database: offer a copy of the file first, then a reset that asks twice. */
export function Recovery({ error, refresh }: { error: string; refresh: () => Promise<void> }) {
  const [note, setNote] = useState<string | null>(null);
  const copy = async () => {
    try { await shareDatabaseCopy(); } catch (e: unknown) { setNote(e instanceof Error ? e.message : 'The copy could not be saved.'); }
  };
  const reset = async () => {
    if (!(await confirm('Reset the records file?', 'Everything stored in LiftSheet on this device will be erased. Save a copy first if you may need it. This cannot be undone.', 'Continue'))) return;
    if (!(await confirm('Erase everything?', 'This is the last step. The unreadable records file will be deleted.', 'Erase'))) return;
    try { await resetDatabaseFile(); await refresh(); } catch (e: unknown) { setNote(e instanceof Error ? e.message : 'The file could not be erased.'); }
  };
  return (
    <View style={styles.box}>
      <Banner tone="error" text={`Your records could not be opened: ${error}`} />
      {note ? <Banner tone="info" text={note} onDismiss={() => setNote(null)} /> : null}
      <Button kind="quiet" icon="backup" label="Save copy" accessibilityLabel="Save a copy of the records file" onPress={() => void copy()} />
      <Button kind="danger" icon="delete" label="Reset records" accessibilityLabel="Reset the records file" onPress={() => void reset()} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { marginBottom: space.l } });
