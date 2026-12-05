import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { deleteAccount, saveAccount } from '../src/data/repository';
import { makeAccount, newId } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

export default function AccountForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records } = useApp();
  const existing = id ? records.accounts.find((a) => a.id === id) : undefined;
  const [label, setLabel] = useState(existing?.label ?? '');
  const [currency, setCurrency] = useState(existing?.currency ?? records.settings.homeCurrency);
  const { error, setError, busy, save } = useFormSave();
  const accountId = useMemo(() => existing?.id ?? newId('a'), [existing?.id]);

  const submit = () => {
    try {
      const account = makeAccount({ id: accountId, label, currency: currency.trim().toUpperCase() });
      void save(async () => { await saveAccount(account); }, 'This account could not be saved.');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This account cannot be saved.');
    }
  };

  const remove = async () => {
    if (!existing) return;
    const n = records.entries.filter((e) => e.accountId === existing.id).length;
    await save(() => deleteAccount(existing.id), 'This account could not be deleted.', () => confirm('Delete this account?', `"${existing.label}" and its ${n} balance ${n === 1 ? 'entry' : 'entries'} will be removed. This cannot be undone.`, 'Delete'));
  };

  return (
    <Screen footer={<Button icon="save" label="Save account" accessibilityLabel="Save this account" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Nickname" icon="tag" value={label} onChangeText={setLabel} maxLength={40} help="A nickname only. Never an account number." />
      <Field
        label="Currency"
        icon="money"
        value={currency}
        onChangeText={(t) => setCurrency(t.toUpperCase())}
        maxLength={3}
        autoCapitalize="characters"
        autoCorrect={false}
        help="Three letters, such as USD or EUR."
      />
      {existing ? <Button kind="danger" icon="delete" label="Delete" accessibilityLabel="Delete this account and its balances" onPress={() => void remove()} disabled={busy} /> : null}
    </Screen>
  );
}
