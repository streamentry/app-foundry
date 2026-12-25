/**
 * Which screen a store-screenshot run opens after Home loads. Pure, so it is tested without React Native.
 * Only used in demo builds (EXPO_PUBLIC_DEMO_SEED=1), from the `-DemoRoute <path>` launch argument that
 * scripts/store/capture-screenshots.mjs passes for each shot in store/shots.json.
 */
export type DemoRoute =
  | { readonly pathname: '/handover-form' }
  | { readonly pathname: '/expenses' }
  | { readonly pathname: '/report' }
  | { readonly pathname: '/entry/[id]'; readonly params: { readonly id: string } };

/** The demo entry with a recorded revision (see demoData.ts), so its history shows. */
export const DEMO_REVISED_ENTRY_ID = 'demo-h2';

export function demoRoute(value: unknown): DemoRoute | null {
  switch (value) {
    case '/handover-form': return { pathname: '/handover-form' };
    case '/expenses': return { pathname: '/expenses' };
    case '/report': return { pathname: '/report' };
    case '/entry': return { pathname: '/entry/[id]', params: { id: DEMO_REVISED_ENTRY_ID } };
    default: return null;
  }
}
