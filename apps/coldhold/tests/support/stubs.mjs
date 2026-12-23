/**
 * Module hooks for device.mjs. They run on their own thread, so the stubs reach the test only through globalThis.
 * `register()` is used because `registerHooks()` needs Node 22.15 and the repository supports 22.13.
 */
const STUBS = {
  'expo-sqlite': 'export const openDatabaseAsync = () => globalThis.coldholdDevice.open();',
  i18n: 'export const region = globalThis.coldholdDevice.device.region; export const t = (key) => key;',
};

export async function resolve(specifier, context, next) {
  if (specifier === 'expo-sqlite') return { url: 'stub:expo-sqlite', shortCircuit: true };
  if (specifier === '../i18n' && context.parentURL?.includes('/src/data/'))
    return { url: 'stub:i18n', shortCircuit: true };
  return next(specifier, context);
}

export async function load(url, context, next) {
  return url.startsWith('stub:')
    ? { format: 'module', source: STUBS[url.slice(5)], shortCircuit: true }
    : next(url, context);
}
