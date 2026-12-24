import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Image, PixelRatio, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import demoPicture from '../../assets/demo-front-yard.jpg';
import { addressOf, isThere } from '../phone/pictures.ts';
import {
  carry,
  fitBox,
  FLAG_LIFT,
  flagAt,
  nearest,
  settle,
  SKETCH,
  STILL,
  toHole,
  toSpot,
  zoomAt,
  type Box,
  type Frame,
  type Size,
  type Spot,
} from '../yard/spot.ts';
import { isDemo } from '../keep/store.ts';
import type { PartKind, Picture } from '../yard/types.ts';
import { Cloth, Hurt, PartPlate } from './Flag.tsx';
import { DARK_RIM, LIGHT_RIM, WELL } from './look.ts';

type Marked = Spot & {
  readonly id: string;
  /** The whole flag as a sentence, for screen readers. */
  readonly say: string;
  readonly hurt: boolean;
  /** Steps back while another station is looked at. It cannot be touched then. */
  readonly faded: boolean;
};
export type Pin = Marked & {
  readonly no: number;
  readonly hollow: boolean;
  /** Just dropped: it lands instead of standing there. */
  readonly fresh: boolean;
};
export type Plate = Marked & { readonly part: PartKind };

const CLOTH = 28;
const WIDTH = 44;
const PLATE = 26;
const FALL = 14;
/** Up to here a touch is a tap; from here on a flag under it can be carried. */
const HOLD_MS = 420;
type Held = Spot & { readonly id: string };

type Placing = {
  readonly box: Box;
  readonly frame: SharedValue<Frame>;
  readonly held: SharedValue<Held | null>;
  readonly still: boolean;
  readonly onTouch: (id: string) => void;
};

/** Keeps a mark on its spot. Runs on the UI thread, so marks stay in place while the picture moves under them. */
function usePlace(
  mark: Marked,
  rise: number,
  falls: boolean,
  { box, frame, held, still }: Placing,
) {
  const { id, u, v, faded } = mark;
  const above = useSharedValue(falls && !still ? FALL : 0);
  const seen = useSharedValue(faded ? 0.16 : 1);
  useEffect(() => {
    above.set(withTiming(0, { duration: 160 }));
  }, [above]);
  useEffect(() => {
    const to = faded ? 0.16 : 1;
    seen.set(still ? to : withTiming(to, { duration: 140 }));
  }, [seen, faded, still]);
  return useAnimatedStyle(() => {
    const inHand = held.get();
    const carried = inHand !== null && inHand.id === id;
    const p = toHole(carried ? inHand : { u, v }, box, frame.get());
    return {
      opacity: seen.get(),
      zIndex: carried ? 2 : 1,
      transform: [{ translateX: p.x - WIDTH / 2 }, { translateY: p.y - rise - above.get() }],
    };
  });
}

/** A mark is a button for screen readers. Fingers are read by the picture as a whole, which knows which mark is nearest. */
const asButton = (mark: Marked, onTouch: (id: string) => void) =>
  ({
    accessible: !mark.faded,
    accessibilityRole: 'button',
    accessibilityLabel: mark.say,
    accessibilityActions: [{ name: 'activate' }],
    onAccessibilityAction: () => onTouch(mark.id),
  }) as const;

const PinMark = memo(function PinMark({ pin, placing }: { pin: Pin; placing: Placing }) {
  const rise = FLAG_LIFT + CLOTH / 2;
  const place = usePlace(pin, rise, pin.fresh, placing);
  return (
    <Animated.View
      {...asButton(pin, placing.onTouch)}
      style={[
        { position: 'absolute', width: WIDTH, height: rise + 4, alignItems: 'center' },
        place,
      ]}
    >
      <Cloth no={pin.no} size={CLOTH} hollow={pin.hollow} />
      <View
        style={{
          width: 4,
          height: FLAG_LIFT - CLOTH / 2,
          backgroundColor: DARK_RIM,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: LIGHT_RIM,
        }}
      />
      {pin.hurt ? (
        <View style={{ position: 'absolute', top: -4, right: 2 }}>
          <Hurt />
        </View>
      ) : null}
    </Animated.View>
  );
});

const PlateMark = memo(function PlateMark({ plate, placing }: { plate: Plate; placing: Placing }) {
  const place = usePlace(plate, WIDTH / 2, false, placing);
  return (
    <Animated.View
      {...asButton(plate, placing.onTouch)}
      style={[
        {
          position: 'absolute',
          width: WIDTH,
          height: WIDTH,
          alignItems: 'center',
          justifyContent: 'center',
        },
        place,
      ]}
    >
      <PartPlate part={plate.part} size={PLATE} />
      {plate.hurt ? (
        <View style={{ position: 'absolute', top: 2, right: 2 }}>
          <Hurt />
        </View>
      ) : null}
    </Animated.View>
  );
});

/** Squares in place of a photo. */
function SketchGrid({ w, h }: Size) {
  const step = w / 12;
  const lines = (count: number) => Array.from({ length: count + 1 }, (_, i) => i * step);
  const line = { position: 'absolute', backgroundColor: '#C6CEC7' } as const;
  return (
    <View style={{ width: w, height: h, backgroundColor: '#F6F8F4' }}>
      {lines(12).map((x) => (
        <View key={`x${x}`} style={[line, { left: x, width: 1, height: h }]} />
      ))}
      {lines(Math.floor(h / step)).map((y) => (
        <View key={`y${y}`} style={[line, { top: y, height: 1, width: w }]} />
      ))}
    </View>
  );
}

/**
 * The yard: one picture that can be pinched and moved, with everything that stands in it. The picture never mirrors, so
 * left in the photo is left in the yard in every language.
 */
export function YardPicture({
  picture,
  pins,
  plates,
  still,
  onLawn,
  onTouch,
  onMoved,
  onLifted,
}: {
  picture: Picture | null;
  pins: readonly Pin[];
  plates: readonly Plate[];
  still: boolean;
  /** A tap where no mark stands. */
  onLawn: (spot: Spot) => void;
  onTouch: (id: string) => void;
  onMoved: (id: string, to: Spot) => void;
  onLifted: () => void;
}) {
  const [hole, setHole] = useState<Size | null>(null);
  const frame = useSharedValue<Frame>(STILL);
  const held = useSharedValue<Held | null>(null);
  const from = useSharedValue<Held | null>(null);
  const holding = useSharedValue(false);
  const travelled = useSharedValue(false);

  const there = picture !== null && (isDemo || isThere(picture));
  const size: Size = picture ?? SKETCH;
  const room = hole ?? { w: 1, h: 1 };
  const box = useMemo(
    () => fitBox({ w: size.w, h: size.h }, { w: room.w, h: room.h }),
    [size.w, size.h, room.w, room.h],
  );

  const measured = ({ nativeEvent: { layout } }: LayoutChangeEvent): void => {
    const next = { w: layout.width, h: layout.height };
    if (hole?.w === next.w && hole.h === next.h) return;
    setHole(next);
    // Turned, split, or a line of words more under the picture: the zoom stays and is brought back into the hole.
    frame.set(settle(frame.get(), fitBox(size, next), next));
  };

  const near = { pins: pins.filter((p) => !p.faded), plates: plates.filter((p) => !p.faded) };
  /** Heads first: they are small and many, a plate is easy to hit. */
  const markAt = (x: number, y: number): Held | null => {
    'worklet';
    const pin = near.pins[flagAt(near.pins, { x, y }, box, frame.get())];
    const plate = near.plates[nearest(near.plates, { x, y }, box, frame.get(), WIDTH / 2)];
    const hit = pin ?? plate;
    return hit === undefined ? null : { id: hit.id, u: hit.u, v: hit.v };
  };
  const put = useCallback(
    (id: string, u: number, v: number) => {
      onMoved(id, { u, v });
      held.set(null);
    },
    [onMoved, held],
  );
  const lawn = (u: number, v: number): void => onLawn({ u, v });

  /** What a finger that did not travel means, however long it stayed: slow taps count like quick ones. */
  const touched = (x: number, y: number): void => {
    'worklet';
    const hit = markAt(x, y);
    const spot = toSpot({ x, y }, box, frame.get());
    if (hit !== null) scheduleOnRN(onTouch, hit.id);
    else if (spot !== null) scheduleOnRN(lawn, spot.u, spot.v);
  };
  const push = (x: number, y: number): void => {
    'worklet';
    const f = frame.get();
    frame.set(settle({ x: f.x + x, y: f.y + y, k: f.k }, box, room));
  };

  const tap = useTapGesture({
    maxDuration: HOLD_MS,
    maxDistance: 12,
    onActivate: ({ x, y }) => {
      'worklet';
      touched(x, y);
    },
  });
  const slide = usePanGesture({
    minDistance: 10,
    averageTouches: true,
    onUpdate: ({ changeX, changeY }) => {
      'worklet';
      push(changeX, changeY);
    },
  });
  const pinch = usePinchGesture({
    onUpdate: ({ focalX, focalY, scaleChange }) => {
      'worklet';
      frame.set(zoomAt(frame.get(), { x: focalX, y: focalY }, scaleChange, box, room));
    },
  });
  const lift = usePanGesture({
    activateAfterLongPress: HOLD_MS,
    maxPointers: 1,
    onActivate: ({ x, y, translationX, translationY }) => {
      'worklet';
      const hit = markAt(x - translationX, y - translationY);
      from.set(hit);
      travelled.set(false);
      holding.set(true);
      if (hit !== null) scheduleOnRN(onLifted);
    },
    onUpdate: ({ translationX, translationY, changeX, changeY }) => {
      'worklet';
      if (!travelled.get() && Math.hypot(translationX, translationY) < 8) return;
      travelled.set(true);
      const start = from.get();
      // Held on the lawn and then moved: that is the picture being moved, only later.
      if (start === null) return push(changeX, changeY);
      const to = carry(start, { x: translationX, y: translationY }, box, frame.get());
      held.set({ id: start.id, u: to.u, v: to.v });
    },
    onFinalize: ({ canceled, x, y }) => {
      'worklet';
      // Also called when a quick tap or a pinch won and nothing was ever held.
      if (!holding.get()) return;
      holding.set(false);
      const mark = held.get();
      if (canceled) held.set(null);
      else if (!travelled.get()) touched(x, y);
      else if (mark !== null) scheduleOnRN(put, mark.id, mark.u, mark.v);
    },
  });
  const all = useCompetingGestures(lift, useSimultaneousGestures(slide, pinch), tap);

  // Drawn larger than it is shown, so that the phone keeps enough of the photo in memory to zoom into.
  const dense = there ? Math.max(1, Math.min(4, size.w / (box.w * PixelRatio.get()))) : 1;
  const sheet = useAnimatedStyle(() => {
    const f = frame.get();
    const corner = toHole({ u: 0, v: 0 }, box, f);
    return {
      transform: [{ translateX: corner.x }, { translateY: corner.y }, { scale: f.k / dense }],
    };
  });
  const placing = useMemo<Placing>(
    () => ({ box, frame, held, still, onTouch }),
    [box, frame, held, still, onTouch],
  );

  return (
    <GestureDetector gesture={all}>
      <View
        onLayout={measured}
        style={{ flex: 1, overflow: 'hidden', direction: 'ltr', backgroundColor: WELL }}
      >
        {hole === null ? null : (
          <>
            <Animated.View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0' }, sheet]}
            >
              {there ? (
                <Image
                  source={isDemo ? demoPicture : { uri: addressOf(picture) }}
                  resizeMode="stretch"
                  resizeMethod="scale"
                  fadeDuration={0}
                  style={{ width: box.w * dense, height: box.h * dense }}
                />
              ) : (
                <SketchGrid w={box.w} h={box.h} />
              )}
            </Animated.View>
            {plates.map((plate) => (
              <PlateMark key={plate.id} plate={plate} placing={placing} />
            ))}
            {pins.map((pin) => (
              <PinMark key={pin.id} pin={pin} placing={placing} />
            ))}
          </>
        )}
      </View>
    </GestureDetector>
  );
}
