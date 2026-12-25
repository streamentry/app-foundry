import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { keyOf, readKey, stringIndex } from '../model/board.ts';
import type { Check } from '../model/checks.ts';
import type { Face, Job, Place } from '../model/types.ts';
import { paneSpeech, tail } from '../model/words.ts';
import { SIDE, useCalm } from '../ui/look.ts';
import { T } from '../ui/T.tsx';
import { Pane } from './Pane.tsx';
import { GAP, paneSize, scrollFor, zoomAfter, ZOOMS } from './size.ts';

const RULER = 22;
const SETTLE = { duration: 120 };

type Props = {
  readonly job: Job;
  readonly face: Face;
  readonly checks: readonly Check[];
  readonly zoom: number;
  readonly onZoom: (zoom: number) => void;
  readonly next: Place | null;
  /** The place to bring into the picture. */
  readonly look: Place | null;
  readonly shaping: boolean;
  readonly hint: string;
  readonly onPane: (key: string) => void;
};

/**
 * The roof. Panning is two real scroll views, one in the other, so it is as smooth as the platform's own and a screen
 * reader can reach panes that are out of the picture. A pinch only scales the drawing on the UI thread; when the fingers
 * lift, the panes are laid out again at the nearest size. Left on the roof stays left in every language.
 */
export function Board({
  job,
  face,
  checks,
  zoom,
  onZoom,
  next,
  look,
  shaping,
  hint,
  onPane,
}: Props) {
  const { fontScale } = useWindowDimensions();
  const calm = useCalm();
  const { width, height } = paneSize(face.lay, zoom, fontScale);
  const down = useRef<ComponentRef<typeof ScrollView>>(null);
  const across = useRef<ComponentRef<typeof ScrollView>>(null);
  const [view, setView] = useState({ width: 0, height: 0 });
  const scale = useSharedValue(1);

  const strings = useMemo(() => stringIndex(job), [job]);
  const flags = useMemo(
    () => new Set(checks.flatMap((c) => (c.kind === 'twin' || c.kind === 'odd' ? [c.key] : []))),
    [checks],
  );

  const [row, col] = [look?.row, look?.col];
  useEffect(() => {
    if (row === undefined || col === undefined || view.width === 0) return;
    const animated = !calm;
    down.current?.scrollTo({
      y: scrollFor(row, height, face.rows, view.height - RULER - SIDE),
      animated,
    });
    across.current?.scrollTo({
      x: scrollFor(col, width, face.cols, view.width - RULER - SIDE),
      animated,
    });
  }, [row, col, width, height, face.rows, face.cols, view, calm]);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      const [least, most] = [ZOOMS[0], ZOOMS[ZOOMS.length - 1] ?? ZOOMS[0]];
      const now = ZOOMS[zoom] ?? least;
      scale.value = Math.min(most / now, Math.max(least / now, e.scale));
    })
    .onEnd(() => {
      scheduleOnRN(settle, scale.value);
      scale.value = calm ? 1 : withTiming(1, SETTLE);
    });
  function settle(by: number): void {
    const wanted = zoomAfter(zoom, by);
    if (wanted !== zoom) onZoom(wanted);
  }
  const pinched = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const seen = (e: LayoutChangeEvent): void => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setView((v) => (v.width === w && v.height === h ? v : { width: w, height: h }));
  };
  const rowsOf = Array.from({ length: face.rows }, (_, r) => r);
  const colsOf = Array.from({ length: face.cols }, (_, c) => c);

  return (
    <GestureDetector gesture={pinch}>
      <View style={{ flex: 1, direction: 'ltr' }} onLayout={seen}>
        <ScrollView ref={down} contentContainerStyle={{ flexGrow: 1 }}>
          <ScrollView
            ref={across}
            horizontal
            contentContainerStyle={{ padding: SIDE / 2, flexGrow: 1 }}
          >
            <Animated.View style={[{ gap: GAP }, pinched]}>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{ flexDirection: 'row', gap: GAP, paddingLeft: RULER }}
              >
                {colsOf.map((c) => (
                  <T
                    key={c}
                    as="small"
                    tone="soft"
                    maxFontSizeMultiplier={1.2}
                    style={{ width, textAlign: 'center' }}
                  >
                    {c + 1}
                  </T>
                ))}
              </View>
              {rowsOf.map((r) => (
                <View key={r} style={{ flexDirection: 'row', alignItems: 'center', gap: GAP }}>
                  <T
                    as="small"
                    tone="soft"
                    maxFontSizeMultiplier={1.2}
                    accessible={false}
                    importantForAccessibility="no"
                    style={{ width: RULER - GAP, textAlign: 'center' }}
                  >
                    {r + 1}
                  </T>
                  {colsOf.map((c) => {
                    const key = keyOf(face.id, { row: r, col: c });
                    const spot = face.spots[r * face.cols + c];
                    const on = strings.get(key);
                    return (
                      <Pane
                        key={key}
                        id={key}
                        width={width}
                        height={height}
                        tail={spot === undefined ? '' : tail(spot.serial)}
                        look={on === undefined ? null : on.strand.look}
                        wired={on === undefined ? '' : `${on.strand.label}${on.pos}`}
                        next={next !== null && next.row === r && next.col === c}
                        flagged={flags.has(key)}
                        state={spot?.off !== true ? 'module' : shaping ? 'ghost' : 'gone'}
                        spoken={paneSpeech(job, key, on ?? null)}
                        hint={hint}
                        onPress={onPane}
                      />
                    );
                  })}
                </View>
              ))}
            </Animated.View>
          </ScrollView>
        </ScrollView>
      </View>
    </GestureDetector>
  );
}
export const placeOf = (key: string | undefined): Place | null =>
  key === undefined ? null : (readKey(key)?.place ?? null);
