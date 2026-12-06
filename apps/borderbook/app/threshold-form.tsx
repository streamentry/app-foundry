import { useState } from 'react';
import { saveSettings } from '../src/data/repository';
import { amountForEdit, parseAmount } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

export default function ThresholdForm() {
  const { records, sep } = useApp();
  const { settings } = records;
  const [amount, setAmount] = useState(settings.thresholdMinor === null ? '' : amountForEdit(settings.thresholdMinor, settings.homeCurrency, sep));
  const { error, setError, busy, save } = useFormSave();

  const submit = (clear: boolean) => {
    try {
      const minor = clear ? null : parseAmount(amount, settings.homeCurrency, sep);
      if (!clear && minor === null) throw new RangeError('Enter the threshold, or choose Clear');
      void save(async () => { await saveSettings({ ...settings, thresholdMinor: minor }); }, 'This threshold could not be saved.');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This threshold cannot be saved.');
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Save threshold" accessibilityLabel="Save this threshold" onPress={() => submit(false)} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field
        label={`Threshold in ${settings.homeCurrency}`}
        icon="scale"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        maxLength={20}
        help="The figure an adviser or a government page gave you. You set this. BorderBook ships none."
      />
      {settings.thresholdMinor !== null ? <Button kind="quiet" icon="close" label="Clear" accessibilityLabel="Clear the threshold" onPress={() => submit(true)} disabled={busy} /> : null}
    </Screen>
  );
}
