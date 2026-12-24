import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { dayOf } from './domain/dates.ts';

/** Today's date, kept right when the app comes back the next morning or stays open past midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayOf(Date.now()));
  useEffect(() => {
    const check = (): void => setToday(dayOf(Date.now()));
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    const timer = setInterval(check, 60_000);
    return () => {
      app.remove();
      clearInterval(timer);
    };
  }, []);
  return today;
}
