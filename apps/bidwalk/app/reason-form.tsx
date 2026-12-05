import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { declineBid, voidBid } from '../src/domain/index.ts';
import { useBid, useRecords } from '../src/state/AppState';
import { Banner, Button, Field, PageHeader, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { useRunner } from '../src/ui/useRunner';

/** The note for declining a presented bid (optional) or the reason for voiding a bid (required). */
export default function ReasonForm() {
  const { bidId, mode } = useLocalSearchParams<{ bidId: string; mode: 'decline' | 'void' }>();
  const entry = useBid(bidId);
  const { commit, today } = useRecords();
  const [text, setText] = useState('');
  const { message, busy, run } = useRunner();
  const voiding = mode === 'void';

  const save = () => void run(async () => {
    if (!entry) throw new RangeError('That bid no longer exists');
    await commit(voiding ? voidBid(entry.bid, today, text) : declineBid(entry.bid, today, text));
    hapticSuccess();
    router.back();
    return null;
  });

  return (
    <Screen footer={<Button kind="danger" icon={voiding ? 'void' : 'close'} label={voiding ? 'Void bid' : 'Mark declined'} accessibilityLabel={voiding ? 'Void this bid' : 'Mark this bid as declined'} onPress={save} disabled={busy || !entry} />}>
      <PageHeader icon={voiding ? 'void' : 'refuse'} reference={voiding ? 'VOID' : 'DECLINED'} title={voiding ? 'Why void this bid?' : 'Client said no'} />
      {message ? <Banner tone={message.tone} text={message.text} /> : null}
      <Field icon="note" label={voiding ? 'Reason' : 'Note'} value={text} onChangeText={setText} multiline maxLength={500}
        help={voiding ? 'Required. A voided bid keeps its number.' : 'Optional.'} />
    </Screen>
  );
}
