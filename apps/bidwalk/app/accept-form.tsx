import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { acceptBid, METHODS, METHOD_LABELS, type AcceptanceMethod } from '../src/domain/index.ts';
import { useBid, useRecords } from '../src/state/AppState';
import { Banner, Button, Choice, DateField, Field, PageHeader, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { useRunner } from '../src/ui/useRunner';

/** The owner's record of who accepted the bid, when and how. It is a note, not an electronic signature. */
export default function AcceptForm() {
  const { bidId } = useLocalSearchParams<{ bidId: string }>();
  const entry = useBid(bidId);
  const { commit, today } = useRecords();
  const [name, setName] = useState(entry?.bid.client ?? '');
  const [on, setOn] = useState(today);
  const [method, setMethod] = useState<AcceptanceMethod>('inPerson');
  const [note, setNote] = useState('');
  const { message, busy, run } = useRunner();

  const save = () => void run(async () => {
    if (!entry) throw new RangeError('That bid no longer exists');
    await commit(acceptBid(entry.bid, { name, acceptedOn: on, method, note }));
    hapticSuccess();
    router.back();
    return null;
  });

  return (
    <Screen footer={<Button icon="save" label="Save record" accessibilityLabel="Save the acceptance record" onPress={save} disabled={busy || !entry} />}>
      <PageHeader icon="ok" reference="ACCEPTANCE" title="Record who said yes" />
      <Banner text="Acceptance record — not an electronic signature" />
      {message ? <Banner tone={message.tone} text={message.text} /> : null}
      <Field icon="person" label="Accepted by" value={name} onChangeText={setName} maxLength={80} />
      <DateField label="Accepted on" value={on} onChange={setOn} />
      <Choice label="How it was given" options={METHODS} value={method} onChange={setMethod} labels={METHOD_LABELS} />
      <Field icon="note" label="Note" value={note} onChangeText={setNote} multiline maxLength={500} />
    </Screen>
  );
}
