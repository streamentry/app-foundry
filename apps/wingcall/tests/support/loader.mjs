const NATIVE = new Set([
  'react',
  'react-native',
  'expo-sqlite',
  'expo-notifications',
  'expo-file-system',
  'expo-sharing',
  'expo-print',
  'expo-haptics',
  'expo-crypto',
  '@foundry/review-request',
]);
export const resolve = async (name, context, next) =>
  NATIVE.has(name)
    ? { url: new URL('./device.mjs', import.meta.url).href, shortCircuit: true }
    : next(name, context);
