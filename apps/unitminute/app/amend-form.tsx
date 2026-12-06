import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { amendLogged } from '../src/data/repository';
import { formatSessionLabel } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';
import { useGuard } from '../src/ui/useGuard';
import { useSession } from '../src/ui/useSession';

/** A correction is a new finished copy with a reason. The logged original is kept as it was. */
export default function AmendForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refresh } = useApp();
  const { session, loaded } = useSession(id);
  const { busy, error, setError, run } = useGuard();
  const [reason, setReason] = useState('');

  if (!loaded) return <Screen><Body muted>Opening the session.</Body></Screen>;
  if (!session || session.status !== 'logged') return <Screen><Body>Only a logged session can be amended.</Body></Screen>;

  const submit = () => void run(async () => {
    if (!reason.trim()) throw new RangeError('Enter a reason');
    const copyId = await amendLogged(session.id, reason);
    hapticSuccess();
    await refresh();
    router.replace({ pathname: '/session/[id]', params: { id: copyId } });
  });

  return (
    <Screen footer={<Button icon="edit" label="Make copy" accessibilityLabel="Make an amended copy" onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${formatSessionLabel(session.number)} stays as logged. The copy can be edited and logged again.`}</Body>
      <Field label="Reason" icon="note" value={reason} onChangeText={setReason} multiline maxLength={200} autoFocus />
    </Screen>
  );
}
