import { useState } from 'react';
import { saveSettings } from '../../data/repository';
import { MAX_NEAR_DAYS, parseWholeNumber, type Settings } from '../../domain/index.ts';
import { Body, Button, SectionLabel } from '../components';
import { Field, Stepper } from '../fields';
import { hapticSuccess } from '../haptics';

type Run = (task: () => Promise<string | null>) => Promise<void>;

/** The near-limit display choice and the home currency. Neither is a rule: both are yours to set. */
export function DisplaySection({ settings, run, busy, refresh }: { settings: Settings; run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const [near, setNear] = useState(String(settings.nearDays));
  const [home, setHome] = useState(settings.homeCurrency);

  const step = (direction: 1 | -1) => {
    const current = /^\d{1,3}$/.test(near.trim()) ? Number(near) : settings.nearDays;
    setNear(String(Math.min(MAX_NEAR_DAYS, Math.max(1, current + direction))));
  };

  const save = () => void run(async () => {
    const next = await saveSettings({ ...settings, nearDays: parseWholeNumber(near, '"Near limit"'), homeCurrency: home.trim().toUpperCase() });
    setNear(String(next.nearDays));
    setHome(next.homeCurrency);
    hapticSuccess();
    await refresh();
    return 'Saved.';
  });

  return (
    <>
      <SectionLabel icon="gauge">Display</SectionLabel>
      <Stepper label="Near limit at" value={near} onChange={setNear} onStep={step} unit="days left" help="A display choice, not a rule. A rule reads Near limit at or under this." />
      <Field
        label="Home currency"
        icon="money"
        value={home}
        onChangeText={(t) => setHome(t.toUpperCase())}
        maxLength={3}
        autoCapitalize="characters"
        autoCorrect={false}
        help="Balances are converted into this, using rates you enter."
      />
      <Body muted>Changing the home currency needs your rates and threshold removed first.</Body>
      <Button icon="save" label="Save" accessibilityLabel="Save display settings" onPress={save} disabled={busy} />
    </>
  );
}
