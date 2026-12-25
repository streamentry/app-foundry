import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { atticText, open, openReadable, startOver, useBoard } from '../keep/store.ts';
import { sendDamaged } from '../phone/papers.ts';
import { Page, Part } from '../ui/Page.tsx';
import { PushButton } from '../ui/Press.tsx';
import { usePaint } from '../ui/style.ts';
import { Txt } from '../ui/Txt.tsx';
import { Empty } from './Empty.tsx';

export async function sendUnreadable(): Promise<void> {
  const text = atticText();
  if (text === null || !(await sendDamaged(text)))
    Alert.alert('No file made', 'The phone could not write or share it. Nothing has changed.');
}

/** Shown instead of the board when the saved data cannot be used. Nothing is written until the owner chooses. */
export function Broken() {
  const paint = usePaint();
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: top + 8, backgroundColor: paint.slab }} />
      <Choices />
    </View>
  );
}

function Choices() {
  const { trouble, bad, sound } = useBoard();
  const [busy, setBusy] = useState(false);
  const send = (): void => {
    setBusy(true);
    void sendUnreadable().finally(() => setBusy(false));
  };
  const failed = (done: boolean): void => {
    if (!done) Alert.alert('Not done', 'The phone could not write it. Nothing has changed.');
  };
  const askOver = (): void =>
    Alert.alert(
      'Start with an empty board?',
      'Your old records stay on this phone, put away. The app will not show them again, but you can send them out as a file.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start empty', style: 'destructive', onPress: () => failed(startOver()) },
      ],
    );

  if (trouble !== 'records')
    return (
      <Page>
        <Empty
          icon="warning"
          line={trouble === 'newer' ? 'Made by a newer Coreturn' : 'The board did not open'}
          hint={
            trouble === 'newer'
              ? 'Update the app. Your cores are untouched.'
              : 'The phone would not let the app read it. Nothing was changed.'
          }
        />
        <PushButton label="Try again" icon="restore" look="hazard" onPress={() => open(true)} />
      </Page>
    );
  return (
    <Page>
      <Empty
        icon="warning"
        line={`${bad} of ${bad + sound} records cannot be read`}
        hint="Nothing was changed or deleted."
      />
      {sound > 0 ? (
        <Part
          head="Go on with the rest"
          hint="The unreadable ones are put away, not deleted. A lost supplier gets a stand-in name."
        >
          <PushButton
            label="Open the rest"
            icon="tag"
            look="hazard"
            disabled={busy}
            onPress={() => failed(openReadable())}
          />
        </Part>
      ) : null}
      <Part head="Save them first" hint="A file with the unreadable records, as they are.">
        <PushButton label="Send file" icon="share" disabled={busy} onPress={send} />
      </Part>
      <Part head="Begin again" hint="You can restore a backup in Settings afterwards.">
        <PushButton label="Start empty" icon="void" look="late" disabled={busy} onPress={askOver} />
      </Part>
      <Txt kind="small" tone="dim">
        Not sure? Close the app. Nothing happens until you choose.
      </Txt>
    </Page>
  );
}
