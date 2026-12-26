/**
 * Which screen a store-screenshot run opens after the records load. Pure, so it is tested without React Native.
 * Only used in demo builds (EXPO_PUBLIC_DEMO_SEED=1), from the `-DemoRoute <path>` launch argument that
 * scripts/store/capture-screenshots.mjs passes for each shot in store/shots.json.
 */
import { DEMO_SITE_ID, DEMO_VISIT_ID } from './demoData.ts';

export type DemoRoute =
  | { readonly pathname: '/visit/[id]'; readonly params: { readonly id: string } }
  | { readonly pathname: '/site/[id]'; readonly params: { readonly id: string } }
  | { readonly pathname: '/report/[id]'; readonly params: { readonly id: string } }
  | { readonly pathname: '/history/[id]'; readonly params: { readonly id: string } };

export function demoRoute(value: unknown): DemoRoute | null {
  switch (value) {
    case '/visit': return { pathname: '/visit/[id]', params: { id: DEMO_VISIT_ID } };
    case '/site': return { pathname: '/site/[id]', params: { id: DEMO_SITE_ID } };
    case '/report': return { pathname: '/report/[id]', params: { id: DEMO_SITE_ID } };
    case '/history': return { pathname: '/history/[id]', params: { id: DEMO_SITE_ID } };
    default: return null;
  }
}
