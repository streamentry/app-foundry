import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { SerialEntry } from '../src/board/SerialEntry.tsx';
import { change } from '../src/keep/change.ts';
import { useJob } from '../src/keep/roofs.ts';
import { moduleAt } from '../src/model/board.ts';
import { dayOf } from '../src/model/days.ts';
import { swapModule } from '../src/model/job.ts';
import { MOST, type SwapReason } from '../src/model/types.ts';
import { REASONS } from '../src/model/valid.ts';
import { group, placeName, REASON } from '../src/model/words.ts';
import { Button, Field, IconButton, Option, Options } from '../src/ui/controls.tsx';
import { DayField } from '../src/ui/DayField.tsx';
import { landed } from '../src/ui/feel.ts';
import { Gone } from '../src/ui/Gone.tsx';
import { useColors } from '../src/ui/look.ts';
import { Page } from '../src/ui/Page.tsx';
import { T } from '../src/ui/T.tsx';
import { useAskOnLeave } from '../src/ui/useLeave.ts';
import { useCount } from '../src/ui/useCount.ts';

/** A service visit: the old serial stays in the history, the new one takes the place. */
export default function SwapPage() {
  const p = useColors();
  const tally = useCount();
  const { id, at } = useLocalSearchParams<{ id: string; at: string }>();
  const job = useJob(id);
  const here = job === undefined ? null : moduleAt(job, at);
  const [fresh, setFresh] = useState<string | null>(null);
  const [reason, setReason] = useState<SwapReason>('fault');
  const [day, setDay] = useState(() => dayOf(new Date()));
  const [note, setNote] = useState('');
  const leave = useAskOnLeave(fresh !== null || note.trim() !== '');
  if (job === undefined || here === null) return <Gone />;

  const save = (): void => {
    if (fresh === null) return;
    const how = { fresh, reason, day, note: note.trim() };
    if (!change(job.id, (j, now) => swapModule(j, here.face.id, here.place, how, now))) return;
    tally('swap');
    landed();
    leave();
    router.back();
  };
  return (
    <Page>
      <T tone="soft">{placeName(job, at)}</T>
      <View style={{ gap: 6 }}>
        <T as="code" tone="soft" style={{ textDecorationLine: 'line-through' }}>
          {group(here.spot.serial)}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="swap" size={24} color={p.chalk} />
          <T as="serial" style={{ flex: 1 }}>
            {fresh === null ? 'New module' : group(fresh)}
          </T>
          {fresh === null ? null : (
            <IconButton icon="edit" label="Change the new serial" onPress={() => setFresh(null)} />
          )}
        </View>
      </View>
      {fresh !== null ? null : (
        <SerialEntry
          job={job}
          face={here.face}
          place={here.place}
          again={0}
          verb="Take"
          onShow={null}
          onSerial={(serial) => {
            setFresh(serial);
            return true;
          }}
        />
      )}
      <Options label="Reason">
        {REASONS.map((r) => (
          <Option key={r} label={REASON[r]} chosen={r === reason} onPress={() => setReason(r)} />
        ))}
      </Options>
      <DayField label="Day of the swap" day={day} onChange={setDay} />
      <Field
        label="Note, optional"
        value={note}
        onChangeText={setNote}
        maxLength={MOST.note}
        multiline
      />
      {/* While the serial is being entered, that is the one thing to do. */}
      {fresh === null ? null : <Button look="main" icon="check" label="Save swap" onPress={save} />}
    </Page>
  );
}
