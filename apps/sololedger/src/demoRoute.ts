/**
 * Which screen a store-screenshot run opens after the tape loads. Pure, so it is tested without React Native.
 * Only used in demo builds (EXPO_PUBLIC_DEMO_SEED=1), from the `-DemoRoute <path>` launch argument that
 * scripts/store/capture-screenshots.mjs passes for each shot in store/shots.json.
 */
import { DEMO_ENTRY_ID } from './demoData.ts';

export type DemoRoute =
  | { readonly pathname: '/entry-form' }
  | { readonly pathname: '/entry/[id]'; readonly params: { readonly id: string } }
  | { readonly pathname: '/quarter'; readonly params: { readonly start: string } };

export function demoRoute(value: unknown, starts: { readonly current: string; readonly previous: string }): DemoRoute | null {
  switch (value) {
    case '/entry-form': return { pathname: '/entry-form' };
    case '/entry': return { pathname: '/entry/[id]', params: { id: DEMO_ENTRY_ID } };
    case '/quarter': return { pathname: '/quarter', params: { start: starts.current } };
    case '/quarter-closed': return { pathname: '/quarter', params: { start: starts.previous } };
    default: return null;
  }
}
