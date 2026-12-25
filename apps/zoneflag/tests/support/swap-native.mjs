/** Sends every native import to one made-up phone, and lets shared packages be read as source. */
const PHONE = new URL('./made-up-phone.mjs', import.meta.url).href;
const PACKAGES = {
  '@foundry/review-request': new URL(
    '../../../../packages/review-request/src/index.ts',
    import.meta.url,
  ).href,
};

export function resolve(name, context, next) {
  if (name in PACKAGES) return { url: PACKAGES[name], shortCircuit: true };
  if (name === 'react' || name === 'react-native' || name.startsWith('expo-'))
    return {
      url: `${PHONE}${name === 'expo-constants' || name.endsWith('kv-store') ? `?${name}` : ''}`,
      shortCircuit: true,
    };
  if (name === './core' && context.parentURL?.includes('review-request'))
    return next('./core.ts', context);
  return next(name, context);
}
