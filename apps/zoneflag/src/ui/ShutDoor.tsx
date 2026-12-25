import { Alert } from 'react-native';
import { open, rawRows, startAnew, useKept, type Shut } from '../keep/store.ts';
import { sendRaw } from '../phone/send.ts';
import { MainButton, SideButton } from './press.tsx';
import { Blank, Sheet } from './Sheet.tsx';

const WORDS: Readonly<Record<Shut, { title: string; hint: string }>> = {
  phone: {
    title: 'The phone will not open the yard',
    hint: 'Storage may be full or locked. Make some room and try again. Nothing was changed.',
  },
  damaged: {
    title: 'The saved yard is damaged',
    hint: 'Nothing was written over it. Send it out first, then start a new one or restore a backup.',
  },
  newer: {
    title: 'Saved by a newer Zoneflag',
    hint: 'Update the app to open this yard. Nothing was changed.',
  },
};

/** In place of the whole app while the saved yard cannot be shown. */
export function ShutDoor() {
  const { state } = useKept();
  if (state === 'open' || state === 'closed') return null;
  const anew = (): void =>
    Alert.alert('Start a new yard?', 'The damaged one stays on this phone under another name.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Start new', style: 'destructive', onPress: () => void startAnew() },
    ]);
  const sendOut = async (): Promise<void> => {
    const raw = rawRows();
    if (raw === null || !(await sendRaw(raw)))
      Alert.alert('Not sent', 'The phone could not make or share the file.');
  };
  return (
    <Sheet>
      <Blank icon="warning" {...WORDS[state]}>
        <MainButton icon="restore" label="Try again" onPress={open} />
        {state === 'damaged' ? (
          <>
            <SideButton
              icon="share"
              label="Send it out"
              say="Send out the damaged yard as a file"
              onPress={() => void sendOut()}
            />
            <SideButton icon="add" label="Start new" hue="alarm" onPress={anew} />
          </>
        ) : null}
      </Blank>
    </Sheet>
  );
}
