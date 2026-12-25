import { sampleBook } from './demoBook.ts';
import { showDemo } from './store.ts';

/** Sample data for screenshots, only in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export function applyDemo(): boolean {
  if (process.env.EXPO_PUBLIC_DEMO_SEED !== '1') return false;
  showDemo(sampleBook(Date.now()));
  return true;
}
