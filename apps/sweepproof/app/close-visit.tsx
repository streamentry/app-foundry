import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useRecords } from '../src/state/AppState';
import { errorText } from '../src/ui/confirm';
import { Button } from '../src/ui/controls';
import { hapticSuccess } from '../src/ui/haptics';
import { Banner, Body, Screen } from '../src/ui/layout';
import { DateTimeField } from '../src/ui/pickers';

/** Closes an unfinished visit with an end time the user sets. Defaults to now; cannot be before the start. */
export default function CloseVisit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits, actions } = useRecords();
  const visit = visits.find((v) => v.id === id);
  const [now] = useState(() => Date.now());
  const [endedAt, setEndedAt] = useState(now);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    try {
      await actions.finishVisit(id, Math.min(endedAt, now));
      hapticSuccess();
      router.dismissTo('/');
    } catch (e: unknown) {
      setError(errorText(e, 'The visit could not be closed.'));
    }
  };
  return (
    <Screen footer={<Button label="Close visit" icon="done" accessibilityLabel="Close visit with this end time" onPress={() => void save()} disabled={!visit} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>Set when the cleaning actually ended.</Body>
      <DateTimeField label="Ended" value={endedAt} onChange={setEndedAt} maximum={now} />
    </Screen>
  );
}
