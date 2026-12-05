import { useState } from 'react';
import { router } from 'expo-router';
import { createQuote } from '../src/data/repository';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { CustomerPicker } from '../src/ui/CustomerPicker';
import { Field } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';
import { useCustomerPick } from '../src/ui/useCustomerPick';

/** Customer picker or quick-add, then the job address and a short title. The quote gets its number when it is created. */
export default function QuoteNew() {
  const { records, today, refresh } = useApp();
  const pick = useCustomerPick(records.customers);
  const [address, setAddress] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setError(null);
    setBusy(true);
    try {
      const id = await createQuote({ customer: pick.resolve(), jobAddress: address, title, today });
      hapticSuccess();
      await refresh();
      router.replace(`/quote/${id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This quote could not be created.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button icon="save" label="Create" accessibilityLabel="Create the quote" onPress={() => void create()} disabled={busy || !pick.query.trim()} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <CustomerPicker pick={pick} />
      <Field label="Job address" icon="location" value={address} onChangeText={setAddress} placeholder="Where the work is" maxLength={200} />
      <Field label="Job" icon="wrench" value={title} onChangeText={setTitle} placeholder="Short title, like Kitchen leak" maxLength={80} />
    </Screen>
  );
}
