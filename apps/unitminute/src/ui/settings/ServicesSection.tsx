import { router } from 'expo-router';
import { useState } from 'react';
import { saveSettings } from '../../data/repository';
import { makeSettings, type ServiceLabel, type Settings } from '../../domain/index.ts';
import { Body, Button, Row, SectionLabel } from '../components';
import { Field } from '../fields';
import { hapticSuccess } from '../haptics';

type Run = (task: () => Promise<string | null>) => Promise<void>;

/** The user's own service labels (no code list is shipped) and the currency for claim amounts. */
export function ServicesSection({ labels }: { labels: readonly ServiceLabel[] }) {
  return (
    <>
      <SectionLabel icon="list">Services</SectionLabel>
      {labels.length === 0 ? <Body muted>No services yet.</Body> : null}
      {labels.map((l) => (
        <Row
          key={l.id} icon={l.timed ? 'timer' : 'done'} title={l.code} subtitle={l.timed ? 'Timed' : 'Untimed, counts once'}
          onPress={() => router.push({ pathname: '/label-form', params: { id: l.id } })} hint="Edits this service"
        />
      ))}
      <Button kind="quiet" icon="add" label="Add service" accessibilityLabel="Add a service label" onPress={() => router.push('/label-form')} />
    </>
  );
}

export function CurrencySection({ settings, locked, run, busy, refresh }: { settings: Settings; locked: boolean; run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const [currency, setCurrency] = useState(settings.currency);
  const save = () => void run(async () => {
    await saveSettings(makeSettings({ ...settings, currency }));
    hapticSuccess();
    await refresh();
    return 'Saved.';
  });
  return (
    <>
      <SectionLabel icon="coins">Currency</SectionLabel>
      <Field
        label="Currency code" icon="coins" value={currency} onChangeText={setCurrency} maxLength={3} autoCapitalize="characters" autoCorrect={false}
        editable={!locked} help={locked ? 'Locked once you have claims, so totals never mix currencies.' : 'Three letters, like USD.'}
      />
      {locked ? null : <Button icon="save" label="Save" accessibilityLabel="Save the currency" onPress={save} disabled={busy} />}
    </>
  );
}
