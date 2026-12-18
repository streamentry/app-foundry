import { useLocalSearchParams, router } from 'expo-router';
import { useRef, useState } from 'react';
import { withdraw } from '../src/data/repository';
import { fieldsChanged, MAX_REASON } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useDiscardGuard } from '../src/ui/useDiscardGuard';
import { describeEntry } from '../src/ui/status';

/** Withdrawing keeps the entry in the log with its reason. It is never deleted one by one. */
export default function WithdrawForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, refresh } = useApp();
  const entry = records.entries.find((e) => e.id === id);
  const [start] = useState({ reason: '' });
  const [reason, setReason] = useState(start.reason);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const allowLeave = useDiscardGuard(!!entry && fieldsChanged(start, { reason }));
  if (!entry) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const submit = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      if (!reason.trim()) throw new RangeError('Enter a reason');
      const ok = await confirm('Withdraw this entry?', 'It stays in the log, marked withdrawn with your reason, and no longer counts toward totals. This cannot be undone.', 'Withdraw');
      if (!ok) return;
      await withdraw(entry.id, reason);
      await refresh();
      allowLeave();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be withdrawn.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button kind="danger" icon="void" label="Withdraw" accessibilityLabel="Withdraw this entry" onPress={() => void submit()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body>{describeEntry(entry, records.settings).title}</Body>
      <Field label="Reason" icon="note" value={reason} onChangeText={setReason} multiline maxLength={MAX_REASON} help="Shown in the history and in reports." />
    </Screen>
  );
}
