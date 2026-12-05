import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteSite, saveSite } from '../src/data/repository';
import { newId } from '../src/domain/text.ts';
import { makeSite, parseInterval } from '../src/domain/site.ts';
import { DEFAULT_INTERVAL_MONTHS } from '../src/domain/types.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Button, Field, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';

export default function SiteForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { sites, inspections, deficiencies, refresh } = useRecords();
  const existing = id ? sites.find((s) => s.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [contact, setContact] = useState(existing?.contact ?? '');
  const [interval, setInterval] = useState(String(existing?.intervalMonths ?? DEFAULT_INTERVAL_MONTHS));
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    const months = parseInterval(interval);
    if (months === null) { setError('Enter the interval as a whole number of months from 1 to 120.'); return; }
    try {
      setSaving(true);
      const site = makeSite({ id: existing?.id ?? newId('site'), name, address, contact, intervalMonths: months, notes });
      await saveSite(site);
      hapticSuccess();
      await refresh();
      if (existing) router.back();
      else router.replace({ pathname: '/site/[id]', params: { id: site.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This site could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const visits = inspections.filter((i) => i.siteId === existing.id).length;
    const found = deficiencies.filter((d) => d.siteId === existing.id).length;
    Alert.alert(
      `Delete ${existing.name}?`,
      `This also deletes ${visits} inspection${visits === 1 ? '' : 's'} and ${found} deficienc${found === 1 ? 'y' : 'ies'} recorded for this site. This cannot be undone. Share a report or save a backup first if you may need them.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete site', style: 'destructive', onPress: () => void (async () => {
            try {
              await deleteSite(existing.id);
              await refresh();
              router.dismissAll();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : 'This site could not be deleted.');
            }
          })(),
        },
      ],
    );
  };

  return (
    <Screen footer={<Button label={existing ? 'Save site' : 'Add site'} disabled={saving} onPress={() => void save()} />}>
      {error ? <Banner tone="error" text={error} /> : null}
      <Field label="Site name" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" returnKeyType="next" />
      <Field label="Address" value={address} onChangeText={setAddress} maxLength={200} autoCapitalize="words" />
      <Field label="Contact" help="A person or phone number you would call about this site." value={contact} onChangeText={setContact} maxLength={80} />
      <Field
        label="Inspection interval in months"
        help="How often you plan to return. You choose this; FlareCheck does not know any required interval."
        value={interval}
        onChangeText={setInterval}
        keyboardType="number-pad"
        maxLength={3}
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline maxLength={500} />
      {existing ? <Button kind="danger" label="Delete this site" onPress={remove} /> : null}
    </Screen>
  );
}
