import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { startCycle } from '../src/data/repository';
import { creditsText, cycleProgress, dateKey, formatCredits, makeCycle, newId, openCycle, parseCredits, suggestNextCycle } from '../src/domain/certs';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function CycleForm() {
  const { certId } = useLocalSearchParams<{ certId: string }>();
  const { certs, cycles, entries, refresh } = useRecords();
  const cert = certs.find((c) => c.id === certId);
  const current = cert ? openCycle(cert.id, cycles) : null;
  const suggestion = current ? suggestNextCycle(current) : null;

  const [start, setStart] = useState<string | null>(suggestion?.start ?? null);
  const [end, setEnd] = useState<string | null>(suggestion?.end ?? null);
  const [required, setRequired] = useState(suggestion?.requiredQuarters ? creditsText(suggestion.requiredQuarters) : '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!cert || !current) {
    return (
      <Screen>
        <Body>This certification is no longer in your records.</Body>
        <Button kind="quiet" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const today = dateKey(new Date());
  const progress = cycleProgress(current, entries, today);

  const submit = () => {
    setError(null);
    if (!start || !end) { setError('Choose the new cycle start and end dates.'); return; }
    let next;
    try {
      next = makeCycle({ id: newId('cyc'), certId: cert.id, start, end, requiredQuarters: parseCredits(required), closedOn: null });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Those cycle details are not valid.');
      return;
    }
    Alert.alert(
      'Start the next cycle?',
      `${current.start} → ${current.end} will be archived with its ${progress.entryCount} entr${progress.entryCount === 1 ? 'y' : 'ies'} (${formatCredits(progress.loggedQuarters)} credits counted). Nothing is deleted, and you can view it any time.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start cycle', onPress: async () => {
            try {
              setSaving(true);
              await startCycle(next, today);
              hapticSuccess();
              await refresh();
              router.back();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'The new cycle could not be started.');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label="Start next cycle" onPress={submit} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body>{cert.name}</Body>
      <Body muted>
        Use this after you have renewed. The current cycle and every entry in it are archived, not deleted. Dates below are
        a suggestion based on the current cycle — check them against what your issuer told you.
      </Body>
      <DateField label="New cycle starts" value={start} onChange={setStart} />
      <DateField label="New cycle ends" value={end} onChange={setEnd} />
      <Field label="Credits required" value={required} onChangeText={setRequired} keyboardType="decimal-pad" placeholder="Optional"
        help="Your issuer's requirement for the new cycle, entered by you." maxLength={7} />
    </Screen>
  );
}
