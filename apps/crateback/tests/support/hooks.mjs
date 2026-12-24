const NATIVE = new Set([
  'expo-sqlite',
  'react',
  'react-native',
  'expo-notifications',
  'expo-file-system',
  'expo-sharing',
]);

export const resolve = (name, context, next) =>
  NATIVE.has(name)
    ? { url: new URL('./native.mjs', import.meta.url).href, shortCircuit: true }
    : next(name, context);
