/**
 * The screen a screenshot build should open, from the `-DemoRoute` launch argument. Only a path inside the app
 * counts, and "/" is where the app starts anyway.
 */
export function demoPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
  return value === '/' ? null : value;
}
