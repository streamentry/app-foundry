import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { Icon } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { finishBack, finishOut, stageOf, type Hire, type Side } from '../src/core/hire.ts';
import { nextOpen, sayProgress } from '../src/core/pairs.ts';
import { GHOST_NAMES, GHOSTS } from '../src/core/settings.ts';
import type { Turn } from '../src/core/size.ts';
import { takesReading } from '../src/core/views.ts';
import { count } from '../src/core/words.ts';
import { openPhoneSettings } from '../src/links.ts';
import { IconButton, MainButton } from '../src/pieces/Buttons.tsx';
import { FinderButton, FinderFrame, Shutter, Slots } from '../src/pieces/Finder.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { useLatch } from '../src/pieces/leave.ts';
import { Say } from '../src/pieces/Say.tsx';
import { FINDER } from '../src/pieces/tint.ts';
import { changeSettings, find, take, work } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

export default function WalkPage() {
  const params = useLocalSearchParams<{ id: string; side: string; view?: string; turn?: string }>();
  const { hires } = useShelf();
  const hire = hires.find((h) => h.id === params.id);
  const side: Side = params.side === 'back' ? 'back' : 'out';
  const open = hire !== undefined && stageOf(hire) === (side === 'out' ? 'collecting' : 'away');
  const [began] = useState(open);
  // While it finishes, the page is on its way out and the hire has left this stage already.
  if (hire !== undefined && !open && began)
    return <View style={{ flex: 1, backgroundColor: FINDER.ground }} />;
  if (hire === undefined || !open) return <Gone />;
  return <Walk hire={hire} side={side} first={params.view} turn={params.turn} />;
}

/** The permission, asked for again whenever the user comes back from the phone's settings. */
function useCamera() {
  const [status, ask, refresh] = useCameraPermissions();
  useEffect(() => {
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh().catch(() => undefined);
    });
    return () => front.remove();
  }, [refresh]);
  return { status, ask };
}

function Walk({
  hire,
  side,
  first,
  turn,
}: {
  hire: Hire;
  side: Side;
  first?: string;
  turn?: string;
}) {
  const track = useTrack();
  const { settings } = useShelf();
  const { status, ask } = useCamera();
  const camera = useRef<CameraView>(null);
  const [current, setCurrent] = useState(
    () =>
      hire.views.find((v) => v.id === first)?.id ??
      nextOpen(hire, side, null) ??
      hire.views[0]?.id ??
      '',
  );
  const [focused, setFocused] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [torch, setTorch] = useState(false);
  const [turnedBy, setTurnedBy] = useState<Turn>(0);
  const once = useLatch();
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const known = useRef(hire.views.length);
  const been = useRef(false);

  // A page above sent the lap on to this view; `turn` differs each time.
  useEffect(() => {
    if (turn !== undefined && first !== undefined) setCurrent(first);
  }, [first, turn]);

  const view = hire.views.find((v) => v.id === current) ?? hire.views[0];
  const still = view?.[side] ?? null;
  const left = nextOpen(hire, side, null) !== null;
  const granted = status?.granted === true;

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      const now = find(hire.id);
      // The first time, the lap starts where it was sent, also at a view that was skipped before.
      if (now !== undefined && been.current) {
        const added = now.views.length > known.current ? now.views.at(-1) : undefined;
        known.current = now.views.length;
        setCurrent((id) => {
          if (added) return added.id;
          const here = now.views.find((v) => v.id === id);
          // Skipped on the page that was just closed, or removed there.
          const done = here === undefined || (side === 'back' && here.skip !== null);
          return done ? (nextOpen(now, side, id) ?? here?.id ?? now.views[0]?.id ?? id) : id;
        });
      }
      been.current = true;
      return () => {
        setFocused(false);
        setReady(false);
      };
    }, [hire.id, side]),
  );

  const shoot = async (): Promise<void> => {
    if (working.current || view === undefined) return;
    working.current = true;
    setBusy(true);
    try {
      const picture = await camera.current?.takePictureAsync({ quality: 0.9, exif: false });
      if (!picture) throw new Error('no picture');
      if (await take(hire.id, side, view.id, picture.uri)) {
        track('feature_used', { feature: side === 'out' ? 'picture_out' : 'picture_back' });
        const now = find(hire.id);
        // Meter and fuel wait on their picture, so that the reading can be written beside it.
        if (now && !takesReading(view.kind)) setCurrent(nextOpen(now, side, view.id) ?? view.id);
      }
    } catch {
      Alert.alert('No picture taken', 'The camera did not answer. Try again.');
    } finally {
      working.current = false;
      setBusy(false);
    }
  };

  const [retaking, setRetaking] = useState<string | null>(null);
  const shown = retaking === current ? null : still;
  const shootAndShow = (): void => {
    void shoot().finally(() => setRetaking(null));
  };

  const leave = (): void => router.dismissTo({ pathname: '/hire', params: { id: hire.id } });
  const finish = (): void => {
    const done = (): void =>
      void once(() => {
        const step = side === 'out' ? finishOut : finishBack;
        if (!work(hire.id, (h) => step(h, Date.now()))) return false;
        track('feature_used', { feature: side === 'out' ? 'walk_out_done' : 'walk_back_done' });
        leave();
        return true;
      });
    const open = hire.views.filter((v) => v.out === null).length;
    if (side === 'back' || open === 0) return done();
    Alert.alert(
      'Finish the walk-round?',
      `${count(open, 'view')} without a picture will be left out. There will be nothing to match there at the return.`,
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'Finish', onPress: done },
      ],
    );
  };

  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width > height;
  if (view === undefined) return <Gone />;
  const canFinish = side === 'out' ? hire.views.some((v) => v.out !== null) : !left;
  const params = { id: hire.id, view: view.id, side };
  const nextStrength = (settings.ghost + 1) % GHOSTS.length;

  const permission =
    status === null ? (
      <View style={{ flex: 1 }} />
    ) : granted && !failed ? null : (
      <NoCamera
        failed={granted && failed}
        canAsk={status.canAskAgain}
        ask={() => void ask().catch(() => undefined)}
      />
    );

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: FINDER.ground,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 4 }}
      >
        <IconButton icon="close" label="Close walk-round" color={FINDER.text} onPress={leave} />
        <View style={{ flex: 1, paddingHorizontal: 4 }} accessibilityLiveRegion="polite">
          <Say
            kind="name"
            numberOfLines={2}
            maxFontSizeMultiplier={1.6}
            style={{ color: FINDER.text, fontSize: 22, lineHeight: 26 }}
          >
            {view.name}
          </Say>
          <Say kind="small" count maxFontSizeMultiplier={1.6} style={{ color: FINDER.dim }}>
            {`${side === 'out' ? 'Going out' : 'Coming back'}, ${sayProgress(hire)}`}
          </Say>
        </View>
        {shown === null && granted && !failed ? (
          <IconButton
            icon={torch ? 'sun' : 'hint'}
            label={torch ? 'Turn light off' : 'Turn light on'}
            color={FINDER.text}
            onPress={() => setTorch(!torch)}
          />
        ) : null}
        {canFinish ? (
          <FinderButton
            icon="done"
            label="Finish"
            spoken={side === 'out' ? 'Finish the walk-round' : 'Finish the return'}
            disabled={busy}
            on={!left}
            onPress={finish}
          />
        ) : null}
      </View>
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        {permission !== null && shown === null ? (
          permission
        ) : (
          <FinderFrame
            camera={camera}
            live={granted && !failed && focused}
            torch={torch}
            ghost={side === 'back' ? view.out : null}
            strength={settings.ghost}
            turn={turnedBy}
            onTurn={setTurnedBy}
            still={shown}
            onReady={() => setReady(true)}
            onFail={() => setFailed(true)}
          />
        )}
        <View style={{ flexDirection: wide ? 'row-reverse' : 'column', alignItems: 'center' }}>
          <View
            style={{
              flexDirection: wide ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'space-evenly',
              alignSelf: 'stretch',
              gap: 8,
              padding: 10,
            }}
          >
            {side === 'back' ? (
              <FinderButton
                icon="skip"
                label="Skip"
                spoken={`Skip ${view.name}`}
                disabled={busy || view.back !== null}
                onPress={() => router.push({ pathname: '/skip', params })}
              />
            ) : (
              <FinderButton
                icon="warning"
                label="Damage"
                spoken={`Damage and details of ${view.name}`}
                on={view.damage !== null}
                disabled={busy}
                onPress={() => router.push({ pathname: '/view', params })}
              />
            )}
            {shown === null ? (
              <Shutter
                name={view.name}
                busy={busy || !ready || !granted || failed}
                onPress={shootAndShow}
              />
            ) : (
              <FinderButton
                icon="camera"
                label="Retake"
                spoken={`Take ${view.name} again`}
                onPress={() => setRetaking(current)}
              />
            )}
            {shown !== null && takesReading(view.kind) ? (
              <FinderButton
                icon="gauge"
                label="Reading"
                spoken={`Write down the reading of ${view.name}`}
                onPress={() => router.push({ pathname: '/view', params })}
              />
            ) : side === 'back' ? (
              <FinderButton
                icon="card"
                label={GHOST_NAMES[settings.ghost] ?? 'Off'}
                spoken={`First picture as a ghost: ${GHOST_NAMES[settings.ghost] ?? 'Off'}. Change strength.`}
                onPress={() => changeSettings({ ghost: nextStrength })}
              />
            ) : (
              <FinderButton
                icon="add"
                label="View"
                spoken="Add a view"
                disabled={busy}
                onPress={() => router.push({ pathname: '/extra', params: { id: hire.id } })}
              />
            )}
          </View>
          <Slots
            views={hire.views}
            side={side}
            current={view.id}
            disabled={busy}
            column={wide}
            onPick={(id) => {
              setRetaking(null);
              setCurrent(id);
            }}
          />
        </View>
      </View>
    </View>
  );
}

function NoCamera({ failed, canAsk, ask }: { failed: boolean; canAsk: boolean; ask: () => void }) {
  const words = failed
    ? 'The camera did not start. Close other apps that use it, then open the walk-round again.'
    : canAsk
      ? 'Hireshot needs the camera to picture what you hire. The pictures stay on this phone.'
      : 'The camera is switched off for Hireshot. Turn it on in the phone settings, then come back.';
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 20, padding: 28 }}>
      <View style={{ alignItems: 'center' }}>
        <Icon name="camera" size={56} color={FINDER.dim} weight="light" />
      </View>
      <Say style={{ color: FINDER.text, textAlign: 'center' }}>{words}</Say>
      {failed ? null : canAsk ? (
        <MainButton
          label="Continue"
          icon="camera"
          spoken="Continue to the camera question"
          onPress={ask}
          onBlack
        />
      ) : (
        <MainButton label="Phone settings" icon="settings" onPress={openPhoneSettings} onBlack />
      )}
    </View>
  );
}
