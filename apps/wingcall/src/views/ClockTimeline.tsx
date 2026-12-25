import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@foundry/icons';
import type { Check, Severity } from '../domain/checks.ts';
import { dropIndex, shiftFor } from '../domain/drag.ts';
import type { Timeline } from '../domain/timeline.ts';
import type { House } from '../domain/types.ts';
import { TOUCH, useInk, useSides, useStill } from '../ui/look.ts';
import { Block } from './Block.tsx';

const SLIDE = 160;
/** So near an edge the page scrolls along, this many points per frame. */
const EDGE_ZONE = 90;
const PACE = 9;
/** Long enough that a scroll that begins on a grip stays a scroll. */
const HOLD = 140;

/** Everything a drag needs, on the UI thread. `from` is -1 while nothing is held. */
type Drag = {
  readonly from: SharedValue<number>;
  readonly to: SharedValue<number>;
  readonly finger: SharedValue<number>;
  /** How far the page is scrolled, now and when the act was picked up. */
  readonly offset: SharedValue<number>;
  readonly base: SharedValue<number>;
  readonly pointer: SharedValue<number>;
  readonly heights: SharedValue<readonly number[]>;
};

export type TimelineHandle = { readonly jump: (itemId: string) => void };
type Props = {
  readonly ref?: Ref<TimelineHandle>;
  readonly timeline: Timeline;
  readonly house: House;
  readonly start: number;
  readonly h24: boolean;
  readonly checks: readonly Check[];
  readonly litId: string | null;
  readonly locked: boolean;
  /** Scrolls away above the first act, when the page is too small for it to stay. */
  readonly head?: ReactNode;
  readonly foot?: ReactNode;
  readonly onOpen: (id: string) => void;
  readonly onMove: (id: string, by: 1 | -1) => void;
  /** Where the held act would land. Null: it was let go. */
  readonly onHover: (order: { readonly from: number; readonly to: number } | null) => void;
  /** False: it was not saved, and everything slides back. */
  readonly onDrop: (from: number, to: number) => boolean;
};

export function ClockTimeline(props: Props) {
  const {
    ref,
    timeline,
    house,
    start,
    h24,
    checks,
    litId,
    locked,
    head,
    foot,
    onOpen,
    onMove,
    onHover,
    onDrop,
  } = props;
  const { rows } = timeline;
  const still = useStill();
  const sides = useSides();
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(scroller);
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  const finger = useSharedValue(0);
  const base = useSharedValue(0);
  const pointer = useSharedValue(0);
  const heights = useSharedValue<readonly number[]>([]);
  const top = useSharedValue(0);
  const view = useSharedValue(0);
  const content = useSharedValue(0);
  const drag = useMemo<Drag>(
    () => ({ from, to, finger, offset, base, pointer, heights }),
    [from, to, finger, offset, base, pointer, heights],
  );

  // Heights are measured, not computed: with large text a block is as tall as its words.
  const measured = useRef(new Map<string, number>());
  const order = useRef<readonly string[]>([]);
  const publish = useCallback(() => {
    heights.value = order.current.map((id) => measured.current.get(id) ?? 0);
  }, [heights]);
  useLayoutEffect(() => {
    order.current = rows.map((r) => r.item.id);
    publish();
    // The new order is on the page, so nothing is held or moved aside any more.
    from.value = -1;
    to.value = -1;
    finger.value = 0;
  }, [rows, publish, from, to, finger]);
  const measure = useCallback(
    (id: string, height: number): void => {
      if (measured.current.get(id) === height) return;
      measured.current.set(id, height);
      publish();
    },
    [publish],
  );

  const headHeight = useRef(0);
  const frame = useRef<ComponentRef<typeof View>>(null);
  const place = (): void => {
    frame.current?.measureInWindow((_x, y, _w, height) => {
      top.value = y;
      view.value = height;
    });
  };

  // Near the upper or lower edge the page moves on under the finger.
  const pull = useFrameCallback(() => {
    if (from.value < 0) return;
    const y = pointer.value - top.value;
    const by = y < EDGE_ZONE ? -PACE : y > view.value - EDGE_ZONE ? PACE : 0;
    const most = Math.max(0, content.value - view.value);
    const next = Math.min(most, Math.max(0, offset.value + by));
    if (by === 0 || next === offset.value) return;
    scrollTo(scroller, 0, next, false);
    to.value = dropIndex(heights.value, from.value, finger.value + next - base.value);
  }, false);

  const hover = useCallback(
    (a: number, b: number): void => {
      pull.setActive(a >= 0);
      onHover(a < 0 ? null : { from: a, to: b });
      if (a >= 0) Haptics.selectionAsync().catch(() => undefined);
    },
    [onHover, pull],
  );
  useAnimatedReaction(
    () => [from.value, to.value] as const,
    (now, last) => {
      if (last && (now[0] !== last[0] || now[1] !== last[1])) scheduleOnRN(hover, now[0], now[1]);
    },
  );
  const drop = useCallback(
    (a: number, b: number): void => {
      if (a !== b && onDrop(a, b)) return;
      from.value = -1;
      to.value = -1;
    },
    [onDrop, from, to],
  );

  useImperativeHandle(ref, () => ({
    jump: (itemId) => {
      const at = order.current.indexOf(itemId);
      const above = order.current
        .slice(0, at)
        .reduce((sum, id) => sum + (measured.current.get(id) ?? 0), 0);
      if (at >= 0)
        scroller.current?.scrollTo({
          y: Math.max(0, headHeight.current + above - 40),
          animated: !still,
        });
    },
  }));

  const worst = useMemo(() => {
    const byItem = new Map<string, Severity>();
    for (const c of checks)
      if (c.itemId !== null && !byItem.has(c.itemId)) byItem.set(c.itemId, c.severity);
    return byItem;
  }, [checks]);

  // Leaving the page in the middle of a drag must not leave the loop running.
  useEffect(() => () => pull.setActive(false), [pull]);

  return (
    <View ref={frame} onLayout={place} style={{ flex: 1 }}>
      <Animated.ScrollView
        ref={scroller}
        onContentSizeChange={(_w, height) => {
          content.value = height;
        }}
        contentContainerStyle={[sides, { paddingTop: 8, paddingBottom: 24 }]}
      >
        <View
          onLayout={(e) => {
            headHeight.current = e.nativeEvent.layout.height;
          }}
        >
          {head}
        </View>
        {rows.map((row, index) => (
          <Slot
            key={row.item.id}
            id={row.item.id}
            index={index}
            drag={drag}
            still={still}
            onMeasure={measure}
          >
            <Block
              row={row}
              index={index}
              count={rows.length}
              start={start}
              h24={h24}
              house={house}
              severity={worst.get(row.item.id) ?? null}
              lit={litId === row.item.id}
              locked={locked}
              onOpen={onOpen}
              onMove={onMove}
              grip={locked ? null : <Grip index={index} drag={drag} onDrop={drop} />}
            />
          </Slot>
        ))}
        {foot}
      </Animated.ScrollView>
    </View>
  );
}

/** A place that follows the finger when it is held, and steps aside when another one is. */
function Slot({
  id,
  index,
  drag,
  still,
  onMeasure,
  children,
}: {
  id: string;
  index: number;
  drag: Drag;
  still: boolean;
  onMeasure: (id: string, height: number) => void;
  children: ReactNode;
}) {
  const ink = useInk();
  const { from, to, finger, offset, base, heights } = drag;
  const moved = useAnimatedStyle(() => {
    if (from.value < 0)
      return { transform: [{ translateY: 0 }], zIndex: 0, elevation: 0, shadowOpacity: 0 };
    if (from.value === index)
      return {
        transform: [{ translateY: finger.value + offset.value - base.value }],
        zIndex: 2,
        elevation: 6,
        shadowOpacity: 0.25,
      };
    const aside = shiftFor(index, from.value, to.value, heights.value[from.value] ?? 0);
    return {
      transform: [{ translateY: still ? aside : withTiming(aside, { duration: SLIDE }) }],
      zIndex: 0,
      elevation: 0,
      shadowOpacity: 0,
    };
  });
  const layout = (e: LayoutChangeEvent): void => onMeasure(id, e.nativeEvent.layout.height);
  return (
    <Animated.View
      onLayout={layout}
      style={[
        {
          backgroundColor: ink.page,
          shadowColor: ink.ink,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
        },
        moved,
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Three lines to hold on to. Hidden from screen readers, who have Move up and Move down on the block itself, as everybody
 * has on the page of the act.
 */
function Grip({
  index,
  drag,
  onDrop,
}: {
  index: number;
  drag: Drag;
  onDrop: (from: number, to: number) => void;
}) {
  const ink = useInk();
  const { from, to, finger, offset, base, pointer, heights } = drag;
  const pan = usePanGesture({
    activateAfterLongPress: HOLD,
    shouldCancelWhenOutside: false,
    onActivate: (e) => {
      'worklet';
      finger.value = 0;
      base.value = offset.value;
      pointer.value = e.absoluteY;
      to.value = index;
      from.value = index;
    },
    onUpdate: (e) => {
      'worklet';
      if (from.value !== index) return;
      finger.value = e.translationY;
      pointer.value = e.absoluteY;
      to.value = dropIndex(heights.value, index, e.translationY + offset.value - base.value);
    },
    onFinalize: (e) => {
      'worklet';
      // Taken away by the system, by a call for example: the act goes back to where it was.
      if (from.value === index) scheduleOnRN(onDrop, index, e.canceled ? index : to.value);
    },
  });
  return (
    <GestureDetector gesture={pan}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ width: TOUCH, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="grip" size={20} color={ink.pencil} />
      </View>
    </GestureDetector>
  );
}
