/** Sends the imports of native modules to the pretend phone, so that the real state and service code runs in Node. */
const PRETEND = [
  'react',
  'react-native',
  'expo-sqlite',
  'expo-notifications',
  'expo-file-system',
  'expo-sharing',
  'expo-haptics',
  'expo-crypto',
  '@foundry/review-request',
];
export async function resolve(name, context, next) {
  return PRETEND.includes(name)
    ? { url: new URL('./phone.mjs', import.meta.url).href, shortCircuit: true }
    : next(name, context);
}
