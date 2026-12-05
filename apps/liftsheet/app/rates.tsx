import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveSettings } from '../src/data/repository';
import {
  currencyCode, deviceDecimalSeparator, formatMinorForEdit, formatRatePercent, localizeNumberText, makeSettings, ODOMETER_UNITS, parseMarkupPercent, parseMoney,
  type OdometerUnit,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { Choice, Field } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';

const SEP = deviceDecimalSeparator();
const UNIT_LABELS: Readonly<Record<OdometerUnit, string>> = { km: 'Kilometers', mi: 'Miles' };

/** Shop labor rate, default parts markup, currency and odometer unit. The owner types every number; there is no price lookup. */
export default function Rates() {
  const { first } = useLocalSearchParams<{ first?: string }>();
  const { settings, refresh } = useRecords();
  const [name, setName] = useState(settings.businessName);
  const [rate, setRate] = useState(settings.laborRateMinor > 0 ? formatMinorForEdit(settings.laborRateMinor, SEP) : '');
  const [markup, setMarkup] = useState(settings.defaultMarkupBps > 0 ? formatRatePercent(settings.defaultMarkupBps, SEP) : '');
  const [currency, setCurrency] = useState(settings.currency);
  const [unit, setUnit] = useState<OdometerUnit>(settings.odometerUnit);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await saveSettings(makeSettings({
        ...settings, businessName: name, laborRateMinor: parseMoney(rate, SEP) ?? 0, defaultMarkupBps: parseMarkupPercent(markup, SEP),
        currency: currencyCode(currency), odometerUnit: unit, onboarded: true,
      }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save the shop rates" disabled={busy} onPress={() => void save()} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {first === '1' ? <Field label="Business name" icon="business" value={name} onChangeText={setName} placeholder="Shown on your PDFs" maxLength={80} /> : null}
      <Field label="Shop labor rate (per hour)" icon="money" value={rate} onChangeText={setRate} keyboardType="decimal-pad" placeholder={localizeNumberText('e.g. 120.00', SEP)}
        help="Offered on each new labor line. You can change it per line." maxLength={14} />
      <Field label="Default parts markup (%)" icon="tag" value={markup} onChangeText={setMarkup} keyboardType="decimal-pad" placeholder={localizeNumberText('Optional, e.g. 25', SEP)}
        help="Offered on each new part line." maxLength={6} />
      <Field label="Currency code" icon="coins" value={currency} onChangeText={setCurrency} autoCapitalize="characters" autoCorrect={false} maxLength={3}
        help="Three letters, like USD or CAD. Each inspection keeps the currency it started with." />
      <Choice<OdometerUnit> label="Odometer unit" options={ODOMETER_UNITS} value={unit} onChange={setUnit} labels={UNIT_LABELS} />
    </Screen>
  );
}
