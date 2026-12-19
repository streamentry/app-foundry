import React, { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useReduceMotion } from './motion';

type Props = {
  /** Fraction of the move already done, 0..1. */
  fraction: number;
  /** Milliseconds the full ring represents. */
  ms: number;
  /** When the current move began (stable while running); null while paused, so the ring stops. */
  startAt: number | null;
  size: number;
  color: string;
  track: string;
  label: string;
  children: ReactNode;
};
/**
 * Countdown ring for one move. It fills linearly on the UI thread (two clipped half rings and a
 * round head), pauses in place, and under Reduce Motion steps with the app's timer instead.
 */
export function Ring({ fraction, ms, startAt, size: S, color, track, label, children }: Props) {
  const reduce = useReduceMotion();
  const [p] = useState(() => new Animated.Value(fraction));
  const w = Math.round(S / 10);
  // Restart the sweep only when the move or the pause state changes, never on every timer tick.
  const startKey = !reduce ? startAt : null;
  useEffect(() => {
    p.stopAnimation();
    if (startKey === null) return undefined;
    p.setValue(fraction);
    const sweep = Animated.timing(p, {
      toValue: 1,
      duration: Math.max(0, (1 - fraction) * ms),
      easing: Easing.linear,
      useNativeDriver: true,
    });
    sweep.start();
    return () => sweep.stop();
    // `fraction` is read only at (re)start; later ticks must not restart the sweep.
  }, [p, ms, startKey]);
  useEffect(() => {
    if (startKey === null) p.setValue(fraction);
  }, [p, fraction, startKey]);
  const ringStyle = { width: S, height: S, borderRadius: S / 2, borderWidth: w } as const;
  const deg = (input: number[], out: number[]) =>
    p.interpolate({
      inputRange: input,
      outputRange: out.map((d) => d + 'deg'),
      extrapolate: 'clamp',
    });
  const cap = {
    position: 'absolute',
    left: S / 2 - w / 2,
    top: 0,
    width: w,
    height: w,
    borderRadius: w / 2,
    backgroundColor: color,
  } as const;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
      style={{ width: S, height: S }}
    >
      <View style={[ringStyle, { position: 'absolute', borderColor: track }]} />
      <View
        style={{ position: 'absolute', left: S / 2, width: S / 2, height: S, overflow: 'hidden' }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            left: -S / 2,
            width: S,
            height: S,
            transform: [{ rotate: deg([0, 0.5, 1], [0, 180, 180]) }],
          }}
        >
          <View style={{ position: 'absolute', width: S / 2, height: S, overflow: 'hidden' }}>
            <View style={[ringStyle, { borderColor: color }]} />
          </View>
        </Animated.View>
      </View>
      <View style={{ position: 'absolute', width: S / 2, height: S, overflow: 'hidden' }}>
        <Animated.View
          style={{
            position: 'absolute',
            width: S,
            height: S,
            transform: [{ rotate: deg([0, 0.5, 1], [0, 0, 180]) }],
          }}
        >
          <View
            style={{
              position: 'absolute',
              left: S / 2,
              width: S / 2,
              height: S,
              overflow: 'hidden',
            }}
          >
            <View style={[ringStyle, { position: 'absolute', left: -S / 2, borderColor: color }]} />
          </View>
        </Animated.View>
      </View>
      <View style={cap} />
      <Animated.View
        style={{
          position: 'absolute',
          width: S,
          height: S,
          transform: [{ rotate: deg([0, 1], [0, 360]) }],
        }}
      >
        <View style={cap} />
      </Animated.View>
      <View
        style={{
          position: 'absolute',
          width: S,
          height: S,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </View>
    </View>
  );
}
