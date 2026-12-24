import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { dayOf } from '../yard/day.ts';
import type { Day } from '../yard/types.ts';

/** Today, also when the app stays open past midnight. */
export function useToday(): Day {
  const [today, setToday] = useState(() => dayOf(Date.now()));
  useEffect(() => {
    const look = (): void => setToday(dayOf(Date.now()));
    const clock = setInterval(look, 60_000);
    const front = AppState.addEventListener('change', look);
    return () => {
      clearInterval(clock);
      front.remove();
    };
  }, []);
  return today;
}
