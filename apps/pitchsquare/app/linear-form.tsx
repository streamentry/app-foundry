import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveJob } from '../src/data/repository';
import { LINEAR_KEYS, LINEAR_LABELS, makeJob, type LinearKey } from '../src/domain/model';
import { lengthDraft, parseLengthDraft, type LengthDraft } from '../src/domain/units';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { LengthField } from '../src/ui/LengthField';
import { deviceDecimalSeparator } from '../src/domain/decimalInput';
const DEC = deviceDecimalSeparator();

type Drafts = Readonly<Record<LinearKey, LengthDraft>>;

export default function LinearForm() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const { jobs, refresh } = useRecords();
  const job = jobs.find((j) => j.id === jobId);
  const units = job?.units ?? 'imperial';
  const [drafts, setDrafts] = useState<Drafts>(() => ({
    eavesT: lengthDraft(units, 'run', job?.eavesT || null, DEC), rakesT: lengthDraft(units, 'run', job?.rakesT || null, DEC),
    ridgesT: lengthDraft(units, 'run', job?.ridgesT || null, DEC), hipsT: lengthDraft(units, 'run', job?.hipsT || null, DEC),
    valleysT: lengthDraft(units, 'run', job?.valleysT || null, DEC),
  }));
  const [errors, setErrors] = useState<Readonly<Partial<Record<LinearKey, string>>>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!job) { setError('This job is no longer here.'); return; }
    const found: Partial<Record<LinearKey, string>> = {};
    const values: Record<LinearKey, number> = { eavesT: 0, rakesT: 0, ridgesT: 0, hipsT: 0, valleysT: 0 };
    for (const k of LINEAR_KEYS) {
      try {
        values[k] = parseLengthDraft(units, 'run', drafts[k], LINEAR_LABELS[k], DEC) ?? 0;
      } catch (e: unknown) {
        found[k] = e instanceof Error ? e.message : 'Not a valid length';
      }
    }
    setErrors(found);
    if (Object.keys(found).length > 0) { setError('Fix the lengths marked below.'); return; }
    try {
      setSaving(true);
      await saveJob(makeJob({ ...job, ...values }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'These measures could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label="Save measures" onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>
        {units === 'metric' ? 'Enter total run lengths in metres. Leave a box empty for zero.' : 'Enter total run lengths in feet; decimals are fine. Leave a box empty for zero.'}
      </Body>
      {LINEAR_KEYS.map((k) => (
        <LengthField key={k} label={LINEAR_LABELS[k]} units={units} mode="run" value={drafts[k]} error={errors[k] ?? null}
          onChange={(d) => setDrafts({ ...drafts, [k]: d })} />
      ))}
    </Screen>
  );
}
