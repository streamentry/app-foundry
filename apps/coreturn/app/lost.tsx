import { useState } from 'react';
import { Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { act } from '../src/keep/act.ts';
import { useBoard } from '../src/keep/store.ts';
import { dayFor, LONGEST, lose, LOST_BECAUSE, type LostWhy } from '../src/logic/shop.ts';
import { LOST_WORDS } from '../src/logic/words.ts';
import { DayEntry, Entry } from '../src/ui/Entry.tsx';
import { CoreTag } from '../src/ui/CoreTag.tsx';
import { useLeaving } from '../src/ui/leave.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { PickRow, PushButton } from '../src/ui/Press.tsx';
import { useToday } from '../src/ui/style.ts';
import { Gone } from '../src/views/Gone.tsx';

/** The charge will not come back. The core leaves the board and stays in the closed list with its reason. */
export default function LostPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop, prefs } = useBoard();
  const track = useTrack();
  const today = useToday();
  const [why, setWhy] = useState<LostWhy>();
  const [note, setNote] = useState('');
  const [day, setDay] = useState<string | null>(null);
  const saveAndLeave = useLeaving(why !== undefined || note !== '' || day !== null);
  const core = shop.cores.find((c) => c.id === id);
  if (core === undefined) return <Gone />;

  const usual = dayFor(core, today);
  const save = (): boolean => {
    if (why === undefined) {
      Alert.alert('Why is it lost?', 'Pick one of the reasons.');
      return false;
    }
    if (!act((now) => lose(now, core.id, why, note, day ?? usual, today), 'task')) return false;
    track('feature_used', { feature: 'core_lost' });
    return true;
  };
  return (
    <Page
      foot={
        <PushButton
          label="Close core"
          icon="void"
          look="hazard"
          wide
          spoken="Close this core as lost"
          onPress={() => saveAndLeave(save)}
        />
      }
    >
      <CoreTag
        core={core}
        supplier={shop.suppliers.find((s) => s.id === core.supplierId)?.name ?? ''}
        today={today}
        prefs={prefs}
      />
      <Part head="Why is it lost?">
        <PickRow
          label="Reason"
          options={LOST_BECAUSE.map((value) => ({ value, label: LOST_WORDS[value] }))}
          chosen={why}
          onPick={setWhy}
        />
        <Entry
          label="Note, only for you"
          icon="note"
          value={note}
          onChange={setNote}
          maxLength={LONGEST.note}
          multiline
        />
        <DayEntry
          label="Closed on"
          day={day ?? usual}
          today={today}
          earliest={core.returned ?? core.pulled ?? core.bought}
          latest={usual}
          onPick={setDay}
        />
      </Part>
    </Page>
  );
}
