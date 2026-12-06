import { router } from 'expo-router';
import { deleteRate } from '../src/data/repository';
import { formatRateDisplay } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, EmptyState, IconButton, Row, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { useRunner } from '../src/ui/useRunner';

/** The tax rates the owner has set. None come with the app, and past entries keep the rate they were saved with. */
export default function Rates() {
  const { records, sep, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const remove = (id: string, name: string) => void run(async () => {
    if (!(await confirm(`Delete ${name}?`, 'Entries already saved keep their own rate. Only this shortcut is removed.', 'Delete'))) return null;
    await deleteRate(id);
    await refresh();
    return null;
  });
  const add = <Button icon="add" label="Add rate" accessibilityLabel="Add a tax rate" onPress={() => router.push('/rate-form')} />;
  return (
    <Screen footer={records.rates.length > 0 ? add : undefined}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Body muted>You set these. Entries already saved keep their own rate.</Body>
      {records.rates.length === 0 ? <EmptyState icon="tag" title="No rates yet">{add}</EmptyState> : null}
      {records.rates.map((r) => (
        <Row
          key={r.id}
          icon="tag"
          title={r.name}
          subtitle={formatRateDisplay(r.bps, sep)}
          onPress={() => router.push({ pathname: '/rate-form', params: { id: r.id } })}
          accessibilityLabel={`${r.name}, ${formatRateDisplay(r.bps, sep)}. Edit`}
          trailing={<IconButton icon="delete" tone="danger" label={`Delete ${r.name}`} onPress={() => remove(r.id, r.name)} disabled={busy} />}
        />
      ))}
    </Screen>
  );
}
