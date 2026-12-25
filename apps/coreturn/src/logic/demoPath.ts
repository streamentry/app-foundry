/**
 * The screen a screenshot build opens after launch, or null. `seed` is EXPO_PUBLIC_DEMO_SEED, which store builds
 * never set, so they get null whatever the launch arguments say. Only a path inside the app counts.
 */
export function demoPath(seed: string | undefined, os: string, value: unknown): string | null {
  if (seed !== '1' || os !== 'ios') return null;
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
  return value === '/' ? null : value;
}
