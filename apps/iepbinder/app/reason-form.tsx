import { useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { changeAction, changeClaim } from '../src/data/repository';
import { closeClaim, dropAction } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Field } from '../src/ui/fields';
import { useFormSave } from '../src/ui/useFormSave';

/** Drops an action item or closes a claim. Both need a short reason and an Alert confirmation, and neither can be undone. */
export default function ReasonForm() {
  const { kind, id } = useLocalSearchParams<{ kind?: string; id?: string }>();
  const { records, today } = useApp();
  const drop = kind === 'drop-action';
  const exists = drop
    ? records.meetings.some((m) => m.actions.some((a) => a.id === id && a.status === 'open'))
    : records.claims.some((c) => c.id === id && c.status !== 'closed');
  const { error, setError, busy, save } = useFormSave();
  const [reason, setReason] = useState('');
  const asking = useRef(false);

  if (!id || !exists || (kind !== 'drop-action' && kind !== 'close-claim')) {
    return <Screen><Body>This item is no longer open.</Body></Screen>;
  }

  const submit = async () => {
    if (asking.current) return;
    asking.current = true;
    const ok = await confirm(
      drop ? 'Drop this action?' : 'Close this claim?',
      drop ? 'It stays in the meeting as dropped, with your reason. It cannot be reopened.' : 'It leaves the open total and keeps its figures and your reason. It cannot be reopened.',
      drop ? 'Drop action' : 'Close claim',
    );
    try {
      if (!ok) return;
      await save(async () => {
        if (drop) await changeAction(id, (stored) => dropAction(stored, reason, today, today));
        else await changeClaim(id, (stored) => closeClaim(stored, reason, today, today));
      });
    } finally {
      asking.current = false;
    }
  };

  return (
    <Screen footer={<Button kind="danger" icon={drop ? 'close' : 'void'} label={drop ? 'Drop action' : 'Close claim'} onPress={() => void submit()} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="Reason" icon="note" value={reason} onChangeText={setReason} maxLength={120} autoFocus placeholder={drop ? 'School changed the plan' : 'Not covered'} help="One short line. It is kept with the record." />
    </Screen>
  );
}
