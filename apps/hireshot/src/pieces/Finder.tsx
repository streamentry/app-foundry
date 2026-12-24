import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Image, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { CameraView } from 'expo-camera';
import { Icon, type IconName } from '@foundry/icons';
import type { Shot, Side, View as HireView } from '../core/hire.ts';
import { GHOSTS } from '../core/settings.ts';
import { frameIn, ghostBox, sideways, type Size, type Turn } from '../core/size.ts';
import { sourceOf } from '../shelf/source.ts';
import { Picture } from './Frames.tsx';
import { CORNER, TOUCH } from './look.ts';
import { Say } from './Say.tsx';
import { FINDER } from './tint.ts';

/** A control on the black of the finder: a symbol with its word below. */
export function FinderButton({
  icon,
  label,
  spoken,
  onPress,
  disabled = false,
  on,
}: {
  icon: IconName;
  label: string;
  spoken: string;
  onPress: () => void;
  disabled?: boolean;
  on?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled, ...(on === undefined ? {} : { selected: on }) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minWidth: 72,
        minHeight: TOUCH + 8,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        paddingHorizontal: 6,
        borderRadius: CORNER,
        borderWidth: 1,
        borderColor: on ? FINDER.text : 'transparent',
        opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={22} color={FINDER.text} />
      <Say kind="small" maxFontSizeMultiplier={1.6} style={{ color: FINDER.text }}>
        {label}
      </Say>
    </Pressable>
  );
}

export function Shutter({
  onPress,
  busy,
  name,
}: {
  onPress: () => void;
  busy: boolean;
  name: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Take picture of ${name}`}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 76,
        height: 76,
        borderRadius: 38,
        borderWidth: 4,
        borderColor: FINDER.text,
        padding: 5,
        opacity: busy ? 0.4 : 1,
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
    >
      <View style={{ flex: 1, borderRadius: 30, backgroundColor: FINDER.text }} />
    </Pressable>
  );
}

type SlotsProps = {
  views: readonly HireView[];
  side: Side;
  current: string;
  disabled: boolean;
  onPick: (id: string) => void;
  column: boolean;
};
const SLOT = 54;
const SPACE = 6;
const stateWord = (view: HireView, side: Side): string =>
  view[side] !== null ? 'taken' : side === 'back' && view.skip !== null ? 'skipped' : 'open';

/** One slot for each view, in walking order. Filled ones show their picture. */
export function Slots({ views, side, current, disabled, onPick, column }: SlotsProps) {
  const scroller = useRef<ScrollViewInstance>(null);
  const index = views.findIndex((v) => v.id === current);
  const follow = useCallback((): void => {
    const place = Math.max(0, index - 2) * (SLOT + SPACE);
    scroller.current?.scrollTo(
      column ? { y: place, animated: false } : { x: place, animated: false },
    );
  }, [index, column]);
  useEffect(follow, [follow]);
  return (
    <ScrollView
      ref={scroller}
      horizontal={!column}
      onLayout={follow}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: SPACE, paddingHorizontal: 12, paddingVertical: 6 }}
    >
      {views.map((view) => {
        const here = view.id === current;
        const shot = view[side];
        const skipped = stateWord(view, side) === 'skipped';
        return (
          <Pressable
            key={view.id}
            accessibilityRole="button"
            accessibilityLabel={`${view.name}, ${stateWord(view, side)}`}
            accessibilityState={{ selected: here, disabled }}
            disabled={disabled}
            onPress={() => onPick(view.id)}
            style={{
              width: SLOT,
              height: SLOT,
              borderWidth: here ? 3 : 1.5,
              borderStyle: shot === null && !here ? 'dashed' : 'solid',
              borderColor: here ? FINDER.text : FINDER.dim,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {shot !== null ? (
              <View style={{ width: '100%' }}>
                <Picture shot={shot} height={SLOT} crop onBlack />
              </View>
            ) : (
              <Icon name={skipped ? 'skip' : 'camera'} size={18} color={FINDER.dim} />
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** The live view with the outgoing picture over it, or the picture that has been taken. All three have one shape. */
export function FinderFrame({
  camera,
  live,
  torch,
  ghost,
  strength,
  turn,
  onTurn,
  still,
  onReady,
  onFail,
}: {
  camera: RefObject<CameraView | null>;
  live: boolean;
  torch: boolean;
  ghost: Shot | null;
  strength: number;
  turn: Turn;
  onTurn: (turn: Turn) => void;
  still: Shot | null;
  onReady: () => void;
  onFail: () => void;
}) {
  const [room, setRoom] = useState<Size>({ width: 0, height: 0 });
  const frame = frameIn(room.width, room.height);
  const source = ghost === null ? null : sourceOf(ghost.file);
  const opacity = GHOSTS[strength] ?? 0;
  const crossed =
    still === null && ghost !== null && opacity > 0 && sideways(ghost) !== sideways(frame);
  const { degrees, ...box } = ghostBox(frame, crossed ? turn : 0);
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) =>
        setRoom({ width: layout.width, height: layout.height })
      }
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
    >
      {frame.width === 0 ? null : (
        <View style={{ ...frame, overflow: 'hidden', backgroundColor: FINDER.frame }}>
          {live ? (
            <CameraView
              ref={camera}
              style={{ flex: 1 }}
              facing="back"
              mode="picture"
              ratio="4:3"
              animateShutter={false}
              enableTorch={torch && still === null}
              onCameraReady={onReady}
              onMountError={onFail}
            />
          ) : null}
          {still === null && source !== null && opacity > 0 ? (
            <Image
              source={source}
              resizeMode="contain"
              fadeDuration={0}
              accessible={false}
              importantForAccessibility="no"
              style={{
                position: 'absolute',
                ...box,
                left: (frame.width - box.width) / 2,
                top: (frame.height - box.height) / 2,
                transform: [{ rotate: `${degrees}deg` }],
                opacity,
              }}
            />
          ) : null}
          {still === null ? null : (
            <View
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                backgroundColor: FINDER.frame,
              }}
            >
              <Picture shot={still} height="100%" onBlack />
            </View>
          )}
          {crossed && ghost !== null ? <Crossed ghost={ghost} turn={turn} onTurn={onTurn} /> : null}
        </View>
      )}
    </View>
  );
}

const NEXT_TURN: Readonly<Record<Turn, Turn>> = { 0: 1, 1: 2, 2: 0 };
/**
 * The first picture was taken with the phone held the other way. Turning the phone helps, unless its rotation is locked:
 * then the finder does not follow, and the ghost can be turned instead.
 */
function Crossed({
  ghost,
  turn,
  onTurn,
}: {
  ghost: Shot;
  turn: Turn;
  onTurn: (turn: Turn) => void;
}) {
  const way = sideways(ghost) ? 'on its side' : 'upright';
  return (
    <View
      style={{
        position: 'absolute',
        bottom: 0,
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingStart: 10,
        backgroundColor: '#000000B3',
      }}
    >
      <Say kind="small" style={{ flex: 1, color: FINDER.text }}>
        {turn === 0 ? `Hold the phone ${way}, as the first time. Or turn the ghost.` : ''}
      </Say>
      <FinderButton
        icon="shed"
        label="Turn"
        spoken="Turn the ghost by a quarter"
        onPress={() => onTurn(NEXT_TURN[turn])}
      />
    </View>
  );
}
