import { dayOf } from './domain/dates.ts';
import { sampleFarm } from './domain/sample.ts';
import { showDemo } from './store.ts';

/** Sample data for screenshots, only in builds made with EXPO_PUBLIC_DEMO_SEED=1. Nothing is scheduled or saved. */
export function applyDemo(): boolean {
  if (process.env.EXPO_PUBLIC_DEMO_SEED !== '1') return false;
  showDemo(sampleFarm(dayOf(Date.now())));
  return true;
}
