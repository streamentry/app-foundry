import { useImperativeHandle, useLayoutEffect, useMemo, useState, type Ref } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { CM, INCH, type Ruler } from '../core/grain.ts';
import { clamp, settleAt, zoomAbout } from '../core/rollview.ts';
import { ClothPicture, type PictureProps } from './ClothPicture.tsx';
import { TAPE_FACE, useColors, useLessMotion } from './looks.ts';

export type RollHandle = { readonly zoomBy: (factor: number) => void; readonly fit: () => void };
type Room = { readonly width: number; readonly height: number };
const TAPE = 34;

/**
 * The roll under the fingers: drag, glide, pinch. Everything while a finger is down happens on the UI thread. When a pinch
 * ends, the drawing is made anew at its new size, so that lines and letters stay sharp.
 */
export function RollTable({
  ref,
  ruler,
  ...picture
}: Omit<PictureProps, 'scale' | 'lying'> & {
  readonly ruler: Ruler;
  readonly ref?: Ref<RollHandle>;
}) {
  const [room, setRoom] = useState<Room | null>(null);
  const measure = ({ nativeEvent }: LayoutChangeEvent): void => {
    const { width, height } = nativeEvent.layout;
    setRoom({ width: width - TAPE, height });
  };
  return (
    <View style={{ flex: 1, overflow: 'hidden', direction: 'ltr' }} onLayout={measure}>
      {room && room.width > 0 ? <Table {...picture} ref={ref} ruler={ruler} room={room} /> : null}
    </View>
  );
}

function Table({
  ref,
  ruler,
  room,
  ...picture
}: Omit<PictureProps, 'scale' | 'lying'> & {
  readonly ruler: Ruler;
  readonly room: Room;
  readonly ref?: Ref<RollHandle>;
}) {
  const colors = useColors();
  const still = useLessMotion();
  const { cloth, length } = picture;
  const [zoom, setZoom] = useState(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  /** What a pinch adds to the size the drawing was made at. */
  const grow = useSharedValue(1);
  const fitted = room.width / cloth.width;
  const [wide, long] = [room.width * zoom, length * fitted * zoom];

  useLayoutEffect(() => {
    grow.value = 1;
    x.value = clamp(x.value, wide, room.width);
    y.value = clamp(y.value, long, room.height);
  }, [grow, x, y, wide, long, room.width, room.height]);

  const pan = usePanGesture({
    averageTouches: true,
    minDistance: 6,
    onBegin: () => {
      'worklet';
      cancelAnimation(x);
      cancelAnimation(y);
    },
    onUpdate: (e) => {
      'worklet';
      x.value = clamp(x.value + e.changeX, wide * grow.value, room.width);
      y.value = clamp(y.value + e.changeY, long * grow.value, room.height);
    },
    onDeactivate: (e) => {
      'worklet';
      if (still || grow.value !== 1) return;
      x.value = withDecay({ velocity: e.velocityX, clamp: [Math.min(0, room.width - wide), 0] });
      y.value = withDecay({ velocity: e.velocityY, clamp: [Math.min(0, room.height - long), 0] });
    },
  });
  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      const from = zoom * grow.value;
      const to = settleAt(from * e.scaleChange);
      grow.value = to / zoom;
      x.value = clamp(zoomAbout(x.value, e.focalX - TAPE, from, to), wide * grow.value, room.width);
      y.value = clamp(zoomAbout(y.value, e.focalY, from, to), long * grow.value, room.height);
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(setZoom, zoom * grow.value);
    },
  });
  const both = useSimultaneousGestures(pan, pinch);

  useImperativeHandle(ref, () => ({
    zoomBy: (factor) => {
      const to = settleAt(zoom * factor);
      x.value = zoomAbout(x.value, room.width / 2, zoom, to);
      y.value = zoomAbout(y.value, room.height / 2, zoom, to);
      setZoom(to);
    },
    fit: () => {
      x.value = 0;
      setZoom(1);
    },
  }));

  const clothStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: grow.value }],
  }));
  const tapeStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { scaleY: grow.value }],
  }));
  const scale = fitted * zoom;
  return (
    <GestureDetector gesture={both}>
      <View style={{ flex: 1, flexDirection: 'row' }} collapsable={false}>
        <View style={{ flex: 1, marginLeft: TAPE, overflow: 'hidden' }}>
          <Animated.View
            style={[{ alignSelf: 'flex-start', transformOrigin: 'top left' }, clothStyle]}
          >
            <ClothPicture {...picture} scale={scale} />
          </Animated.View>
        </View>
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            {
              position: 'absolute',
              left: 0,
              top: 0,
              width: TAPE,
              height: Math.max(long, room.height),
              backgroundColor: colors.tape,
              transformOrigin: 'top left',
            },
            tapeStyle,
          ]}
        >
          <Ticks length={length} scale={scale} ruler={ruler} color={colors.ontape} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** Inches or centimeters from the cut end, as many as can be read. */
function Ticks({
  length,
  scale,
  ruler,
  color,
}: {
  length: number;
  scale: number;
  ruler: Ruler;
  color: string;
}) {
  const [unit, steps] =
    ruler === 'inch' ? [INCH, [6, 12, 36, 72, 180]] : [CM, [10, 20, 50, 100, 500]];
  const every = steps.find((s) => s * unit * scale >= 26) ?? 1000;
  const marks = useMemo(
    () =>
      Array.from(
        { length: Math.min(400, Math.floor(length / (every * unit)) + 1) },
        (_, i) => i * every,
      ),
    [length, every, unit],
  );
  return marks.map((n) => (
    <View key={n} style={{ position: 'absolute', top: n * unit * scale, left: 0, right: 0 }}>
      <View style={{ height: 1, width: 12, alignSelf: 'flex-end', backgroundColor: color }} />
      {n > 0 ? (
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={{
            fontFamily: TAPE_FACE,
            fontSize: 10,
            color,
            position: 'absolute',
            left: 3,
            top: -7,
          }}
        >
          {n}
        </Text>
      ) : null}
    </View>
  ));
}
