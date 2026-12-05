import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { readingsBetween, ticksBetween } from '../data/repository.ts';
import type { ChecklistTick } from '../domain/checklist.ts';
import { addDays, dateKey, dayEndMs, dayStartMs } from '../domain/dates.ts';
import type { Reading } from '../domain/readings.ts';

export interface LogData { readonly readings: Reading[]; readonly ticks: ChecklistTick[] }

/** Loads the last `days` days of readings and ticks each time the screen gains focus. */
export function useLogData(days: number): { data: LogData | null; error: string | null } {
  const [data, setData] = useState<LogData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useFocusEffect(useCallback(() => {
    let active = true;
    const today = dateKey(new Date());
    const start = addDays(today, -(days - 1));
    Promise.all([readingsBetween(dayStartMs(start), dayEndMs(today), 6000), ticksBetween(start, today)])
      .then(([readings, ticks]) => { if (active) setData({ readings, ticks }); })
      .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'The log could not be opened.'); });
    return () => { active = false; };
  }, [days]));
  return { data, error };
}
