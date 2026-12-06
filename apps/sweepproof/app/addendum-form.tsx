import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useRecords } from '../src/state/AppState';
import { errorText } from '../src/ui/confirm';
import { Button, Field } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';
import { Banner, Body, Screen } from '../src/ui/layout';

/** A correction to a closed visit is a new dated entry. The original record never changes. */
export default function AddendumForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { actions } = useRecords();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    try {
      await actions.addAddendum(id, text);
      hapticSuccess();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'The addendum could not be saved.'));
    }
  };
  return (
    <Screen footer={<Button label="Save addendum" icon="save" onPress={() => void save()} disabled={text.trim() === ''} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>Added with today's date. The visit itself stays as recorded.</Body>
      <Field label="Addendum" value={text} onChangeText={setText} multiline maxLength={500} autoFocus placeholder="e.g. Sinks were also wiped" />
    </Screen>
  );
}
