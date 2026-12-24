import { useRef, useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { change } from '../src/act.ts';
import { saveCustomer } from '../src/domain/ledger.ts';
import { MAX_NAME, MAX_NOTE } from '../src/domain/types.ts';
import { newId } from '../src/ids.ts';
import { useBook } from '../src/store.ts';
import { StampButton, WriteLine } from '../src/ui/controls.tsx';
import { Missing } from '../src/ui/Missing.tsx';
import { ScrollSheet } from '../src/ui/Paper.tsx';

export default function CustomerEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { book } = useBook();
  const known = book.customers.find((c) => c.id === id);
  const [name, setName] = useState(known?.name ?? '');
  const [note, setNote] = useState(known?.note ?? '');
  const done = useRef(false);
  if (id !== undefined && !known) return <Missing />;

  const save = (): void => {
    if (done.current) return; // The second half of a double tap.
    const base = known ?? { id: newId(), retired: false, createdAt: Date.now() };
    if (!change((b) => saveCustomer(b, { ...base, name, note }))) return;
    done.current = true;
    router.back();
  };
  return (
    <ScrollSheet>
      <Stack.Screen options={{ title: known ? 'Edit customer' : 'New customer' }} />
      <WriteLine
        label="Name"
        value={name}
        onChangeText={setName}
        maxLength={MAX_NAME}
        autoFocus={!known}
        autoCapitalize="words"
        returnKeyType="next"
      />
      <WriteLine
        label="Door note"
        placeholder="Back gate, ring twice"
        value={note}
        onChangeText={setNote}
        maxLength={MAX_NOTE}
        multiline
      />
      <StampButton label="Save customer" icon="save" onPress={save} disabled={name.trim() === ''} />
    </ScrollSheet>
  );
}
