import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { Icon } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { BOX_FAULTS } from '../src/core/box.ts';
import type { Hire } from '../src/core/hire.ts';
import { bytesOf, order } from '../src/core/pairs.ts';
import { sayBytes } from '../src/core/size.ts';
import { sayStamp } from '../src/core/time.ts';
import { count } from '../src/core/words.ts';
import { arrival, dismiss } from '../src/device/arrival.ts';
import { unpack } from '../src/device/carry.ts';
import { LineButton, MainButton } from '../src/pieces/Buttons.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { useStay } from '../src/pieces/leave.ts';
import { useTint } from '../src/pieces/look.ts';
import { Page, Part } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { useShelf } from '../src/shelf/store.ts';

const MOST_NAMED = 4;
function Contents({ hires }: { hires: readonly Hire[] }) {
  const tint = useTint();
  const names = order(hires).flatMap((g) => g.hires.map((h) => h.thing));
  const size = hires.reduce((sum, h) => sum + bytesOf(h), 0);
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Icon name="photo" size={28} color={tint.dim} />
      <View style={{ flex: 1 }}>
        <Say kind="strong">{`${count(hires.length, 'hire')}, ${sayBytes(size)}`}</Say>
        <Say tone="dim">
          {names.slice(0, MOST_NAMED).join(', ')}
          {names.length > MOST_NAMED ? ` and ${names.length - MOST_NAMED} more` : ''}
        </Say>
      </View>
    </View>
  );
}

/** What comes in and what is here, before anything is changed. */
export default function RestorePage() {
  const track = useTrack();
  const { hires } = useShelf();
  const [box] = useState(arrival);
  const [busy, setBusy] = useState(false);
  // Half unpacked is nothing: the page stays until it is done or refused.
  const release = useStay(busy);
  useEffect(() => dismiss, []);
  if (box === null) return <Gone />;
  const { box: coming } = box;
  const here = new Set(hires.map((h) => h.id));
  const missing = coming.hires.filter((h) => !here.has(h.id)).length;

  const run = async (how: 'add' | 'replace'): Promise<void> => {
    if (busy) return;
    setBusy(true);
    const outcome = await unpack(box, how);
    setBusy(false);
    if (outcome !== 'done')
      return Alert.alert('Not restored', `${BOX_FAULTS[outcome]} Your hires here are unchanged.`);
    track('feature_used', { feature: 'backup_restored' });
    release();
    router.dismissTo('/');
  };
  const replace = (): void =>
    Alert.alert(
      'Replace everything here?',
      `${count(hires.length, 'hire')} on this phone and all their pictures will be deleted. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Replace', style: 'destructive', onPress: () => void run('replace') },
      ],
    );
  const empty = hires.length === 0;
  const words = busy ? 'Unpacking pictures' : empty ? 'Restore' : 'Add missing';
  return (
    <Page
      foot={
        <MainButton
          label={words}
          icon="restore"
          spoken={
            empty
              ? 'Restore this backup'
              : `Add ${count(missing, 'hire')} that are not on this phone`
          }
          busy={busy || (!empty && missing === 0)}
          onPress={() => void run(empty ? 'replace' : 'add')}
        />
      }
    >
      <Stack.Screen options={{ title: 'Restore' }} />
      <Part title="In the backup" note={`Made ${sayStamp(coming.savedAt)}`}>
        <Contents hires={coming.hires} />
      </Part>
      {empty ? null : (
        <>
          <Part
            title="On this phone"
            note={
              missing === 0
                ? 'Every hire of the backup is here already.'
                : `${count(missing, 'hire')} of the backup ${missing === 1 ? 'is' : 'are'} not here yet.`
            }
          >
            <Contents hires={hires} />
          </Part>
          <Part title="Or start over from the backup">
            <LineButton
              label="Replace all"
              icon="swap"
              tone="alert"
              busy={busy}
              onPress={replace}
            />
          </Part>
        </>
      )}
    </Page>
  );
}
