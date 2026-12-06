import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addChild, MAX_CHILDREN, MAX_CHILD_NAME } from '../domain/index.ts';
import { Banner, IconButton, Row } from './components';
import { Field } from './fields';
import { space } from './theme';

/** Children by first name or initials. Names are only labels for picking; nothing else about a child is stored. */
export function ChildrenEditor({ value, onChange }: { value: readonly string[]; onChange: (next: string[]) => void }) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    if (!draft.trim()) return;
    try {
      onChange(addChild(value, draft));
      setDraft('');
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'That name could not be added.');
    }
  };

  return (
    <View>
      {value.map((name) => (
        <Row
          key={name} icon="person" title={name}
          trailing={<IconButton icon="close" well={false} label={`Remove ${name}`} onPress={() => onChange(value.filter((n) => n !== name))} />}
        />
      ))}
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {value.length < MAX_CHILDREN ? (
        <View style={styles.addRow}>
          <View style={styles.input}>
            <Field
              label="Child" icon="person" value={draft} onChangeText={setDraft} maxLength={MAX_CHILD_NAME} autoCapitalize="words"
              returnKeyType="done" onSubmitEditing={add} help="A first name or initials is enough."
            />
          </View>
          <IconButton icon="add" label="Add child" onPress={add} disabled={!draft.trim()} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  addRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s, marginTop: space.s },
  input: { flex: 1 },
});
