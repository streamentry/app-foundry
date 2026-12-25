import { useState } from 'react';
import { Alert, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { MiniRoof } from '../src/board/MiniRoof.tsx';
import { useJob } from '../src/keep/roofs.ts';
import { countJob, isDone } from '../src/model/checks.ts';
import { dayOf, sayDay } from '../src/model/days.ts';
import { jobText } from '../src/model/summary.ts';
import type { Job } from '../src/model/types.ts';
import { open } from '../src/model/words.ts';
import { giveCsv, givePdf } from '../src/phone/files.ts';
import { offerNudges } from '../src/ui/ask.ts';
import { Button, Line } from '../src/ui/controls.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { useColors } from '../src/ui/look.ts';
import { Page } from '../src/ui/Page.tsx';
import { useCount } from '../src/ui/useCount.ts';

export default function Give() {
  const p = useColors();
  const tally = useCount();
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useJob(id);
  const [busy, setBusy] = useState(false);
  if (job === undefined) return <Gone />;
  const done = isDone(job);
  const blank = countJob(job).modules === 0;

  const hand = async (kind: 'pdf' | 'csv', make: (job: Job) => Promise<boolean>): Promise<void> => {
    if (busy) return;
    setBusy(true);
    const given = await make(job);
    setBusy(false);
    if (!given) return Alert.alert('No file was made', 'Free some storage, then try again.');
    tally(kind);
    if (!job.sample) offerNudges();
  };
  const sendText = (): void => {
    Share.share({ message: jobText(job) }).then(
      () => tally('text'),
      () => Alert.alert('The message did not open', 'Try the PDF instead.'),
    );
  };
  return (
    <Page>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end' }}>
        {job.faces.map((f) => (
          <MiniRoof key={f.id} face={f} box={110} />
        ))}
      </View>
      {done ? (
        <Line icon="done" tone="good" title="All mapped" detail="Nothing to check" />
      ) : (
        <Line
          icon="warning"
          tone="warn"
          title={blank ? 'No roof drawn yet' : 'Still open'}
          detail={blank ? '' : `${open(job)}. The copy will say so.`}
          onPress={() => router.push({ pathname: '/checks', params: { id } })}
          end={<Icon name="chevronRight" size={18} color={p.soft} />}
        />
      )}
      <Button
        look="main"
        icon="pdf"
        label="Share PDF"
        spoken="Share the map as a PDF"
        disabled={busy || blank}
        onPress={() => void hand('pdf', givePdf)}
      />
      <Button
        icon="exportTable"
        label="Share CSV"
        spoken="Share all serials as a CSV table"
        disabled={busy || blank}
        onPress={() => void hand('csv', giveCsv)}
      />
      <Button icon="message" label="Send summary" disabled={blank} onPress={sendText} />
      {job.sentAt === null ? null : (
        <Line
          icon="history"
          title={sayDay(dayOf(new Date(job.sentAt)))}
          detail={
            job.sentAt < job.changedAt ? 'Last copy. Changed since.' : 'Last copy, still up to date'
          }
        />
      )}
    </Page>
  );
}
