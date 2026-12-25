/** Native modules come from device.mjs, everything else from where it is. */
const NATIVE =
  /^(react|react-native|expo-(sqlite|notifications|file-system|print|sharing|haptics|crypto)|@foundry\/review-request)$/;
export const resolve = (specifier, context, next) =>
  NATIVE.test(specifier)
    ? { url: new URL('device.mjs', import.meta.url).href, shortCircuit: true }
    : next(specifier, context);
