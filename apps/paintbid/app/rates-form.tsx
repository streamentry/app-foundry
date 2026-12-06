import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { saveQuote, saveSettings } from '../src/data/repository';
import { editDraft, localizeNumberText, parseRatesFields, ratesToFields, UNIT_LABELS, type RatesFields } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { Field, ToggleRow } from '../src/ui/inputs';

export default function RatesForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { quotes, settings, sep, refresh } = useRecords();
  const quote = quotes.find((q) => q.id === id);
  const [f, setF] = useState<RatesFields | null>(() => (quote ? ratesToFields(quote, sep) : null));
  const [saveDefaults, setSaveDefaults] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (!quote || !f) return <Screen><Body>This quote no longer exists.</Body></Screen>;
  if (quote.status !== 'draft') return <Screen><Body>Only a draft can be edited. Duplicate the quote to change it.</Body></Screen>;
  const set = (patch: Partial<RatesFields>) => setF((v) => (v ? { ...v, ...patch } : v));
  const u = UNIT_LABELS[quote.unit];
  const ph = (text: string) => localizeNumberText(text, sep);

  const submit = async () => {
    setError(null);
    setSaving(true);
    try {
      const parsed = parseRatesFields(f, sep);
      await saveQuote(editDraft(quote, parsed));
      if (saveDefaults) await saveSettings({ ...settings, rates: parsed.rates, paint: parsed.paint, hourlyRateMinor: parsed.hourlyRateMinor });
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button label="Save rates" icon="save" onPress={submit} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <ToggleRow label="Price by labor hours" icon="timer" value={f.laborMode} onChange={(laborMode) => set({ laborMode })}>
        <Field label="Hourly rate" icon="money" value={f.hourly} onChangeText={(hourly) => set({ hourly })} keyboardType="decimal-pad" placeholder={ph('e.g. 55.00')} maxLength={14} />
      </ToggleRow>
      <SectionLabel>Your prices, per coat</SectionLabel>
      <Field label={`Walls, per ${u.area}`} icon="crafts" value={f.walls} onChangeText={(walls) => set({ walls })} keyboardType="decimal-pad" placeholder={ph('e.g. 0.55')} maxLength={14} />
      <Field label={`Ceiling, per ${u.area}`} icon="crafts" value={f.ceiling} onChangeText={(ceiling) => set({ ceiling })} keyboardType="decimal-pad" placeholder={ph('e.g. 0.60')} maxLength={14} />
      <Field label={`Trim, per ${u.length}`} icon="crafts" value={f.trim} onChangeText={(trim) => set({ trim })} keyboardType="decimal-pad" placeholder={ph('e.g. 1.25')} maxLength={14} />
      <Field label="Each door" icon="door" value={f.door} onChangeText={(door) => set({ door })} keyboardType="decimal-pad" placeholder={ph('e.g. 45.00')} maxLength={14} />
      <Field label="Each window" icon="door" value={f.window} onChangeText={(window) => set({ window })} keyboardType="decimal-pad" placeholder={ph('e.g. 30.00')} maxLength={14} />
      <SectionLabel>Paint</SectionLabel>
      <Field label={`Coverage, ${u.area} per container`} icon="gauge" value={f.coverage} onChangeText={(coverage) => set({ coverage })} keyboardType="decimal-pad" placeholder="Leave blank for no paint line" maxLength={9} />
      <Field label="Container price" icon="tag" value={f.containerPrice} onChangeText={(containerPrice) => set({ containerPrice })} keyboardType="decimal-pad" placeholder={ph('e.g. 38.50')} maxLength={14} />
      <Field label="Markup (%)" icon="receipt" value={f.markup} onChangeText={(markup) => set({ markup })} keyboardType="decimal-pad" placeholder="Optional" maxLength={6} />
      <ToggleRow label="Use for new quotes" icon="backup" value={saveDefaults} onChange={setSaveDefaults} />
    </Screen>
  );
}
