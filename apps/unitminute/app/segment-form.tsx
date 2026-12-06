import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { editSegmentMinutes } from '../src/data/repository';
import { parseMinutes, sessionUnits, setSegmentMinutes } from '../src/domain/index.ts';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { plural } from '../src/ui/format';
import { useFormSave } from '../src/ui/useFormSave';
import { useSession } from '../src/ui/useSession';

/** Edits the whole minutes of one segment of a finished session, and shows the units that result. */
export default function SegmentForm() {
  const { sessionId, segmentId } = useLocalSearchParams<{ sessionId: string; segmentId: string }>();
  const { session, loaded } = useSession(sessionId);
  const segment = session?.segments.find((s) => s.id === segmentId);
  const { error, setError, busy, save } = useFormSave();
  const [minutes, setMinutes] = useState<string | null>(null);

  if (!loaded) return <Screen><Body muted>Opening the session.</Body></Screen>;
  if (!session || !segment || session.status !== 'finished') return <Screen><Body>This segment can no longer be edited.</Body></Screen>;

  const text = minutes ?? String(segment.minutes);
  const preview = (() => {
    try {
      const edited = setSegmentMinutes(session, segment.id, parseMinutes(text));
      const u = sessionUnits(edited, 0);
      return `${plural(u.timedMinutes, 'min', 'min')} timed gives ${u.resolved ? plural(u.totalUnits, 'unit', 'units') : 'a tie to choose'}.`;
    } catch {
      return null;
    }
  })();

  const submit = () => void save(async () => { await editSegmentMinutes(session.id, segment.id, parseMinutes(text)); });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the minutes" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label={`Minutes for ${segment.code}`} icon="timer" value={text} onChangeText={setMinutes} keyboardType="number-pad" maxLength={4} autoFocus help="Whole minutes, 0 to 1,440." />
      {preview ? <Body muted>{preview}</Body> : null}
      <Body muted>Changing minutes clears a tie choice.</Body>
    </Screen>
  );
}
