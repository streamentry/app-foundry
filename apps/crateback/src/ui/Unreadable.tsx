import { Alert } from 'react-native';
import { load, setAside, type Snapshot } from '../store.ts';
import { Blank } from './Blank.tsx';
import { PlainButton, StampButton } from './controls.tsx';
import { ScrollSheet } from './Paper.tsx';
import { saveUnreadable } from './saveUnreadable.ts';

const why = (failure: Snapshot['failure']): string => {
  if (failure === null || failure === 'storage') return 'The phone would not open it.';
  if (failure === 'newer_version') return 'A newer Crateback wrote it. Update the app to open it.';
  return 'Part of it is damaged.';
};

/** Shown instead of the app when the saved book cannot be read. Nothing is written while this is up. */
export function Unreadable({ failure }: { failure: Snapshot['failure'] }) {
  // A newer book is not broken, and a phone that will not open the file cannot set it aside either.
  const damaged = failure !== 'newer_version' && failure !== 'storage' && failure !== null;
  const startEmpty = (): void =>
    Alert.alert(
      'Start an empty book?',
      'The damaged book stays on this phone and can be saved as a file from Settings. You can then restore a backup.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start empty',
          style: 'destructive',
          onPress: () => {
            if (!setAside())
              Alert.alert('Not changed', 'The phone refused. Restart it, then try again.');
          },
        },
      ],
    );
  return (
    <ScrollSheet>
      <Blank
        icon="warning"
        line="The book could not be read"
        hint={`${why(failure)} Nothing has been changed or deleted.`}
      >
        <StampButton label="Try again" icon="restore" onPress={load} />
        {failure === 'storage' ? null : (
          <PlainButton label="Save a copy" icon="share" onPress={saveUnreadable} />
        )}
        {damaged ? <PlainButton label="Start empty" icon="document" onPress={startEmpty} /> : null}
      </Blank>
    </ScrollSheet>
  );
}
