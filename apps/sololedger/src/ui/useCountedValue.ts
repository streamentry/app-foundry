import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 160;

/**
 * Counts to a new whole number over 160 ms. With reduced motion, or when the value is unchanged, it jumps straight there.
 * A handful of frames only, so it is cheap enough to run on the JS thread.
 */
export function useCountedValue(target: number, reduceMotion: boolean): number {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduceMotion || from.current === target) {
      from.current = target;
      setValue(target);
      return undefined;
    }
    const start = Date.now();
    const origin = from.current;
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / DURATION_MS);
      const next = t >= 1 ? target : Math.round(origin + (target - origin) * t);
      from.current = next;
      setValue(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduceMotion]);
  return value;
}
