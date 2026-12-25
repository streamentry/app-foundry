/**
 * The page a build for store pictures opens after its first one, or null. `seed` is EXPO_PUBLIC_DEMO_SEED, which
 * store builds never set; `value` is what iOS holds for the `-DemoRoute` launch argument.
 */
export function demoPath(seed: string | undefined, os: string, value: unknown): string | null {
  if (seed !== '1' || os !== 'ios') return null;
  if (typeof value !== 'string' || !value.startsWith('/') || value === '/') return null;
  return value;
}
