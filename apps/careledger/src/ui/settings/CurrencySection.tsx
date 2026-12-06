import { useState } from 'react';
import { saveSettings } from '../../data/repository';
import { parseSettingsForm, type Settings } from '../../domain/index.ts';
import { Button, SectionLabel } from '../components';
import { Field } from '../fields';
import { hapticSuccess } from '../haptics';

type Run = (task: () => Promise<string | null>) => Promise<void>;

/** The currency code. Locked once bills or expenses exist so totals never mix currencies. */
export function CurrencySection({ settings, locked, run, busy, refresh }: {
  settings: Settings; locked: boolean; run: Run; busy: boolean; refresh: () => Promise<void>;
}) {
  const [currency, setCurrency] = useState(settings.currency);
  const save = () => void run(async () => {
    await saveSettings(parseSettingsForm(currency, settings.setupDone));
    hapticSuccess();
    await refresh();
    return 'Saved.';
  });
  return (
    <>
      <SectionLabel icon="coins">Currency</SectionLabel>
      <Field
        label="Currency code"
        icon="coins"
        value={currency}
        onChangeText={setCurrency}
        maxLength={3}
        autoCapitalize="characters"
        autoCorrect={false}
        editable={!locked}
        help={locked ? 'Locked once you have bills or expenses, so totals never mix currencies.' : 'Three letters, like USD.'}
      />
      {locked ? null : <Button icon="save" label="Save" accessibilityLabel="Save the currency" onPress={save} disabled={busy} />}
    </>
  );
}
