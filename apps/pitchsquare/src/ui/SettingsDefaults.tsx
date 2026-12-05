import { useState } from 'react';
import { saveSettings } from '../data/repository';
import { makeSettings } from '../domain/model';
import {
  bundlesBox, parseBundlesPerSquare, parsePercent, percentBox, UNIT_LABELS, UNIT_SYSTEMS, type UnitSystem,
} from '../domain/units';
import { useRecords } from '../state/AppState';
import { Banner, Body, Button, Choice, Field, SectionLabel } from './components';
import { hapticSuccess } from './haptics';
import { deviceDecimalSeparator } from '../domain/decimalInput';
const DEC = deviceDecimalSeparator();

/** Defaults for new jobs and the business details printed on the estimate PDF. */
export function SettingsDefaults() {
  const { settings, refresh } = useRecords();
  const [units, setUnits] = useState<UnitSystem>(settings.units);
  const [waste, setWaste] = useState(percentBox(settings.wasteBp, DEC));
  const [bundles, setBundles] = useState(bundlesBox(settings.bundlesTenths, DEC));
  const [tax, setTax] = useState(percentBox(settings.taxBp, DEC));
  const [valid, setValid] = useState(String(settings.validDays));
  const [currency, setCurrency] = useState(settings.currency);
  const [business, setBusiness] = useState(settings.businessName);
  const [contact, setContact] = useState(settings.businessContact);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  const save = async () => {
    try {
      if (!/^\d{1,3}$/.test(valid.trim())) throw new RangeError('Validity: enter a whole number of days');
      await saveSettings(makeSettings({
        units, wasteBp: parsePercent(waste, 'Waste', 5000, DEC) ?? settings.wasteBp,
        bundlesTenths: parseBundlesPerSquare(bundles, DEC) ?? settings.bundlesTenths,
        taxBp: parsePercent(tax, 'Tax', undefined, DEC) ?? 0, validDays: Number(valid.trim()), currency, businessName: business, businessContact: contact,
      }));
      hapticSuccess();
      await refresh();
      setMessage({ text: 'Defaults saved. They apply to new jobs; existing jobs keep their own values.', tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? e.message : 'Defaults could not be saved.', tone: 'error' });
    }
  };

  return (
    <>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <SectionLabel>Defaults for new jobs</SectionLabel>
      <Choice label="Measurement units" options={UNIT_SYSTEMS} value={units} onChange={setUnits} labels={UNIT_LABELS} />
      <Field label="Waste (%)" value={waste} onChangeText={setWaste} keyboardType="decimal-pad" maxLength={6} help="Your own starting point, 10 % unless you change it." />
      <Field label="Bundles per square" value={bundles} onChangeText={setBundles} keyboardType="decimal-pad" maxLength={4} />
      <Field label="Tax (%)" value={tax} onChangeText={setTax} keyboardType="decimal-pad" maxLength={6} />
      <Field label="Estimate valid for (days)" value={valid} onChangeText={setValid} keyboardType="number-pad" maxLength={3} />
      <Field label="Currency symbol" value={currency} onChangeText={setCurrency} maxLength={4} help="Shown before amounts. PitchSquare does not convert currencies." />

      <SectionLabel>On the estimate PDF</SectionLabel>
      <Field label="Business name (optional)" value={business} onChangeText={setBusiness} maxLength={80} />
      <Field label="Contact details (optional)" value={contact} onChangeText={setContact} multiline maxLength={500} placeholder="Phone, email, licence number you want shown" />
      <Body muted>Anything you type here appears on the PDF exactly as written.</Body>
      <Button label="Save defaults" onPress={save} />
    </>
  );
}
