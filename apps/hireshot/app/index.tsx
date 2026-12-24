import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReviewAtRest } from '@foundry/review-request';
import type { Hire } from '../src/core/hire.ts';
import { order, search, type Group } from '../src/core/pairs.ts';
import { sendUnread } from '../src/device/papers.ts';
import { IconButton, LineButton, MainButton } from '../src/pieces/Buttons.tsx';
import { Field } from '../src/pieces/Field.tsx';
import { useEdges, useNow, useTint } from '../src/pieces/look.ts';
import { EmptyPair, Notice } from '../src/pieces/Notice.tsx';
import { Column, Foot } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { HireStrip } from '../src/pieces/Strip.tsx';
import { changeSettings } from '../src/shelf/act.ts';
import { review } from '../src/shelf/review.ts';
import { open, useShelf } from '../src/shelf/store.ts';

const HEADS: Readonly<Record<Group['key'], string>> = {
  out: 'Out',
  deposit: 'Deposit open',
  closed: 'Closed',
};
const SEARCH_FROM = 8;
type Row = { readonly key: string; readonly head?: string; readonly hire?: Hire };
const rowsOf = (hires: readonly Hire[]): Row[] =>
  order(hires).flatMap(({ key, hires: group }) => [
    { key, head: HEADS[key] },
    ...group.map((hire) => ({ key: hire.id, hire })),
  ]);

export default function Hires() {
  const tint = useTint();
  const { phase, hires, unread, settingsLost } = useShelf();
  const { top } = useSafeAreaInsets();
  const edges = useEdges();
  const now = useNow();
  const [typed, setTyped] = useState('');
  const rows = useMemo(() => rowsOf(search(hires, typed)), [hires, typed]);
  useReviewAtRest(review, () => phase === 'ready' && unread.length === 0 && typed === '');

  if (phase !== 'ready') return <Shut newer={phase === 'newer'} />;
  const start = () => router.push('/edit');
  return (
    <View style={{ flex: 1, backgroundColor: tint.ground }}>
      <View
        style={{
          ...edges,
          paddingTop: top + 8,
          paddingBottom: 8,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Say kind="title" style={{ flex: 1 }}>
          Hires
        </Say>
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {unread.length > 0 ? <UnreadLine count={unread.length} /> : null}
      {settingsLost ? <SettingsLost /> : null}
      {hires.length === 0 ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          <EmptyPair />
        </ScrollView>
      ) : (
        <FlashList
          data={rows}
          keyExtractor={(row) => row.key}
          getItemType={(row) => (row.hire ? 'hire' : 'head')}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            hires.length >= SEARCH_FROM ? (
              <View style={{ paddingBottom: 16 }}>
                <Column>
                  <Field
                    label="Find a hire"
                    icon="search"
                    value={typed}
                    onChange={setTyped}
                    autoCorrect={false}
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                  />
                </Column>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <Notice
              icon="search"
              title="No hire with these words"
              hint="Try the thing, the firm or the agreement number."
            >
              <LineButton label="Show all" icon="undo" onPress={() => setTyped('')} />
            </Notice>
          }
          renderItem={({ item }) =>
            item.hire ? (
              <HireStrip hire={item.hire} now={now} />
            ) : (
              <View style={{ ...edges, paddingBottom: 10 }}>
                <Say
                  kind="small"
                  tone="dim"
                  accessibilityRole="header"
                  style={{ fontWeight: '700' }}
                >
                  {item.head}
                </Say>
              </View>
            )
          }
        />
      )}
      <Foot>
        <MainButton label="New hire" icon="camera" onPress={start} />
      </Foot>
    </View>
  );
}

function UnreadLine({ count }: { count: number }) {
  return (
    <Column>
      <LineButton
        label="Send unreadable"
        icon="warning"
        tone="alert"
        spoken={`${count} saved hires cannot be read. Send them as a file.`}
        onPress={() => void sendUnread()}
      />
      <Say kind="small" tone="dim">
        {`${count === 1 ? 'One saved hire' : `${count} saved hires`} could not be read. Nothing was deleted.`}
      </Say>
    </Column>
  );
}

/** Nudges stay silent meanwhile, because the lost settings may have said no. */
function SettingsLost() {
  return (
    <Column>
      <LineButton
        label="Keep usual settings"
        icon="warning"
        tone="alert"
        onPress={() => void changeSettings({})}
      />
      <Say kind="small" tone="dim">
        Your settings could not be read. Your hires are not affected.
      </Say>
    </Column>
  );
}

function Shut({ newer }: { newer: boolean }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <Notice
        icon="warning"
        title={newer ? 'Made by a newer Hireshot' : 'The saved hires did not open'}
        hint={
          newer
            ? 'Update the app to see your hires. Nothing was changed.'
            : 'Nothing was changed. Do not delete the app: your pictures are in it.'
        }
      >
        <MainButton label="Try again" icon="undo" onPress={open} />
      </Notice>
    </View>
  );
}
