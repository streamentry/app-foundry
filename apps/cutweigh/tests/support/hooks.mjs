/** Module hook: native packages resolve to the stand-in, so the app's own state and service code runs in Node. */
const NATIVE = new Set([
  'react',
  'react-native',
  'expo-crypto',
  'expo-file-system',
  'expo-haptics',
  'expo-notifications',
  'expo-sharing',
  'expo-sqlite',
  '@foundry/review-request',
]);
const url = new URL('./device.mjs', import.meta.url).href;
export const resolve = (name, context, next) =>
  NATIVE.has(name) ? { url, shortCircuit: true } : next(name, context);
