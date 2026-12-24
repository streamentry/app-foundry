import { router } from 'expo-router';
import { Blank } from './Blank.tsx';
import { StampButton } from './controls.tsx';
import { ScrollSheet } from './Paper.tsx';

/** A link or an old screen that points at something the book no longer has. */
export function Missing() {
  return (
    <ScrollSheet>
      <Blank icon="empty" line="Not in the book" hint="It may have gone with a restored backup.">
        <StampButton label="Open round" icon="list" onPress={() => router.dismissTo('/')} />
      </Blank>
    </ScrollSheet>
  );
}
