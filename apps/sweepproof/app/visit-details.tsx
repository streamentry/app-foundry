import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useRecords } from '../src/state/AppState';
import { errorText } from '../src/ui/confirm';
import { Button, Field } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';
import { Banner, Screen } from '../src/ui/layout';

export default function VisitDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits, actions } = useRecords();
  const visit = visits.find((v) => v.id === id);
  const [cleaner, setCleaner] = useState(visit?.cleaner ?? '');
  const [notes, setNotes] = useState(visit?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    try {
      await actions.setVisitText(id, { cleaner, notes });
      hapticSuccess();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'That could not be saved.'));
    }
  };
  return (
    <Screen footer={<Button label="Save details" icon="save" onPress={() => void save()} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Cleaner name" value={cleaner} onChangeText={setCleaner} maxLength={80} placeholder="Who cleaned" />
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline maxLength={2000} placeholder="Optional" />
    </Screen>
  );
}
