import { useState } from 'react';
import { Alert, Image, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { freshId } from '../src/ids.ts';
import { useKept } from '../src/keep/store.ts';
import { change } from '../src/phone/act.ts';
import { addressOf, dropPictures, isThere, VIEW_EDGE } from '../src/phone/pictures.ts';
import { Write } from '../src/ui/fields.tsx';
import { getPicture } from '../src/ui/getPicture.ts';
import { useLook } from '../src/ui/look.ts';
import { Chips, MainButton, PickChip, SideButton } from '../src/ui/press.tsx';
import { Group, NotHere, Sheet } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { showYard } from '../src/ui/showYard.ts';
import { useOnce } from '../src/ui/useOnce.ts';
import { useToday } from '../src/ui/useToday.ts';
import { useUnsaved } from '../src/ui/useUnsaved.ts';
import { addView, editView, LIMITS, removeView } from '../src/yard/change.ts';
import { many } from '../src/yard/say.ts';
import type { Picture, View as YardView } from '../src/yard/types.ts';

const USUAL = ['Front yard', 'Back yard', 'Left side', 'Right side', 'Driveway'];

export default function ViewPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { yard } = useKept();
  const view = yard.views.find((v) => v.id === id);
  if (id !== undefined && view === undefined) return <NotHere />;
  return <ViewForm view={view ?? null} />;
}

function ViewForm({ view }: { view: YardView | null }) {
  const look = useLook();
  const today = useToday();
  const { yard } = useKept();
  const unused = USUAL.filter((name) => !yard.views.some((v) => v.name === name));
  const start = view?.name ?? unused[0] ?? '';
  const [name, setName] = useState(start);
  const [picture, setPicture] = useState<Picture | null>(view?.picture ?? null);
  const [busy, setBusy] = useState(false);
  const flags = yard.heads.filter((h) => h.at.view === view?.id).length;
  const swapped = picture?.file !== view?.picture?.file;
  const letGo = useUnsaved(swapped || (view !== null && name !== start));

  const fetch = async (from: 'camera' | 'library'): Promise<void> => {
    setBusy(true);
    const got = await getPicture(from, VIEW_EDGE);
    setBusy(false);
    if (got === null) return;
    // The one chosen a moment ago is in nobody's yard yet.
    if (picture !== null && swapped) dropPictures([picture.file]);
    setPicture(got);
  };
  const [newId] = useState(freshId);
  const once = useOnce();
  const save = (): boolean => {
    const done = change((y) =>
      view === null
        ? addView(y, { id: newId, name, picture, addedOn: today })
        : editView(y, view.id, { name, picture }),
    );
    if (!done) return false;
    letGo();
    if (view === null) showYard({ view: newId });
    else router.back();
    return true;
  };
  const remove = (): void => {
    if (view === null) return;
    const flagWords =
      flags === 0 ? 'It has no flags.' : `${many(flags, 'flag')} on it will go too.`;
    Alert.alert(`Delete ${view.name}?`, `${flagWords} Repairs and buried parts are kept.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (!change((y) => removeView(y, view.id))) return;
          letGo();
          router.back();
        },
      },
    ]);
  };
  const there = picture !== null && isThere(picture);
  return (
    <Sheet
      foot={
        <MainButton
          icon="save"
          label="Save view"
          off={busy || name.trim() === ''}
          onPress={() => once(save)}
        />
      }
    >
      <Stack.Screen options={{ title: view === null ? 'New view' : 'View' }} />
      <View
        style={{
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: look.panel,
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 220,
        }}
      >
        {there ? (
          <Image
            accessibilityLabel={`Picture of ${name}`}
            source={{ uri: addressOf(picture) }}
            style={{ width: '100%', aspectRatio: picture.w / picture.h, maxHeight: 380 }}
            resizeMode="contain"
          />
        ) : (
          <View style={{ alignItems: 'center', gap: 8, padding: 24 }}>
            <Icon name="sketch" size={56} color={look.press} weight="light" />
            <Type cut="strong">
              {picture === null ? 'Sketch grid' : 'Picture missing on this phone'}
            </Type>
            <Type cut="small" hue="soft" style={{ textAlign: 'center' }}>
              Works without a photo. You can add one later.
            </Type>
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        <SideButton
          icon="camera"
          label="Take photo"
          off={busy}
          onPress={() => void fetch('camera')}
        />
        <SideButton
          icon="library"
          label="Choose photo"
          off={busy}
          onPress={() => void fetch('library')}
        />
        {picture !== null ? (
          <SideButton
            icon="sketch"
            label="Use sketch"
            hue="ink"
            off={busy}
            onPress={() => {
              if (swapped) dropPictures([picture.file]);
              setPicture(null);
            }}
          />
        ) : null}
      </View>
      {swapped && flags > 0 ? (
        <Type cut="small" hue="soft">
          The flags keep their places. Look them over if the new picture is from another spot.
        </Type>
      ) : null}
      <Group name="Name" bare>
        <Chips name="Usual names">
          {USUAL.map((usual) => (
            <PickChip
              key={usual}
              label={usual}
              chosen={name === usual}
              onPress={() => setName(usual)}
            />
          ))}
        </Chips>
        <Write name="Or your own" value={name} onChangeText={setName} maxLength={LIMITS.name} />
      </Group>
      {view === null ? null : (
        <SideButton icon="delete" label="Delete view" hue="alarm" onPress={remove} />
      )}
    </Sheet>
  );
}
