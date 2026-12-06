import { useEffect, useRef, useState } from 'react';
import { useReduceMotion } from './motion';

/** Counts a whole number to its new value over 160ms. With reduced motion the value swaps instantly. */
export function useCountUp(target: number, durationMs = 160): number {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduce || from.current === target) {
      from.current = target;
      setShown(target);
      return undefined;
    }
    const start = from.current;
    const began = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - began) / durationMs);
      setShown(Math.round(start + (target - start) * t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); from.current = target; };
  }, [target, reduce, durationMs]);
  return shown;
}
