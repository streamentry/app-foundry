import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

/** Motion tokens (DESIGN.md, Motion). Only transform and opacity animate, always on the native driver. */
export const motion = {
  quick: 150,
  enter: 300,
  grow: 450,
  /** Material 3 emphasized decelerate: screens and the completion badge settle quickly and calmly. */
  settle: Easing.bezier(0.05, 0.7, 0.1, 1),
  standard: Easing.bezier(0.2, 0, 0, 1),
};

let known: boolean | null = null;
/** Follows iOS Reduce Motion and Android Remove animations. Starts static until the setting is known. */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(known ?? true);
  useEffect(() => {
    let live = true;
    const update = (on: boolean) => {
      known = on;
      if (live) setReduce(on);
    };
    AccessibilityInfo.isReduceMotionEnabled()
      .then(update)
      .catch(() => update(false));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

type Beat = { ms: number; to: number; blink?: true };
const total = (beats: readonly Beat[]) => beats.reduce((t, b) => t + b.ms, 0);

/**
 * Keyframes over one loop (0..1) that ease each beat with a sine in-out curve. The native driver
 * cannot run easing functions inside `interpolate`, so the curve is sampled into linear segments.
 */
export function track(start: number, beats: readonly Beat[], samples = 8) {
  const ms = total(beats);
  const inputRange = [0];
  const outputRange = [start];
  let t = 0;
  let from = start;
  for (const b of beats) {
    const steps = b.to === from ? 1 : samples;
    for (let k = 1; k <= steps; k++) {
      const f = k / steps;
      inputRange.push((t + b.ms * f) / ms);
      outputRange.push(from + ((b.to - from) * (1 - Math.cos(Math.PI * f))) / 2);
    }
    t += b.ms;
    from = b.to;
  }
  inputRange[inputRange.length - 1] = 1;
  return { inputRange, outputRange };
}

/** Eyelid scale over one loop: open, except a soft close and reopen in the middle of blink beats. */
export function blinkTrack(beats: readonly Beat[]) {
  const ms = total(beats);
  const inputRange = [0];
  const outputRange = [1];
  let t = 0;
  for (const b of beats) {
    if (b.blink) {
      const mid = t + b.ms / 2;
      inputRange.push((mid - 120) / ms, mid / ms, (mid + 120) / ms);
      outputRange.push(1, 0.12, 1);
    }
    t += b.ms;
  }
  inputRange.push(1);
  outputRange.push(1);
  return { inputRange, outputRange };
}

/**
 * A 0..1 loop clock on the UI thread. It starts at the phase matching `startAt`, so the figure and
 * the cue text agree, freezes in place when `startAt` is null (paused), and shows a still frame when
 * `still` is set (Reduce Motion).
 */
export function useLoop(ms: number, startAt: number | null, still: number | null) {
  const [t] = useState(() => new Animated.Value(still ?? 0));
  useEffect(() => {
    t.stopAnimation();
    if (still !== null) {
      t.setValue(still);
      return undefined;
    }
    if (startAt === null) return undefined;
    const f = ((((Date.now() - startAt) % ms) + ms) % ms) / ms;
    t.setValue(f);
    let loop: Animated.CompositeAnimation | undefined;
    const run = (duration: number) =>
      Animated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true });
    const first = run((1 - f) * ms);
    first.start(({ finished }) => {
      if (!finished) return;
      t.setValue(0);
      loop = Animated.loop(run(ms));
      loop.start();
    });
    return () => {
      first.stop();
      loop?.stop();
    };
  }, [t, ms, startAt, still]);
  return t;
}
