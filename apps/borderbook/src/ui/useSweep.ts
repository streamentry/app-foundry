import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 300;

/**
 * Eases a 0..1 value toward a new target over 300 ms, for the gauge arc sweep. With reduced motion, or an unchanged
 * target, it jumps straight there. A few dozen frames only, so it runs on the JS thread.
 */
export function useSweep(target: number, reduceMotion: boolean): number {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduceMotion || from.current === target) {
      from.current = target;
      setValue(target);
      return undefined;
    }
    const origin = from.current;
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / DURATION_MS);
      const eased = 1 - (1 - t) ** 3;
      const next = t >= 1 ? target : origin + (target - origin) * eased;
      from.current = next;
      setValue(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduceMotion]);
  return value;
}
