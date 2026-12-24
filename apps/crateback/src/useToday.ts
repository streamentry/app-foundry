import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { dayOf, type Day } from './domain/days.ts';

const CHECK_MS = 60_000;

/** Today where the phone is. Follows midnight, and the next morning when the app comes back. */
export function useToday(): Day {
  const [today, setToday] = useState(() => dayOf(new Date()));
  useEffect(() => {
    const look = (): void => setToday(dayOf(new Date()));
    const timer = setInterval(look, CHECK_MS);
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') look();
    });
    return () => {
      clearInterval(timer);
      front.remove();
    };
  }, []);
  return today;
}
