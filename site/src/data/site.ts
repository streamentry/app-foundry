import contact from './contact.json';

export const siteName = 'Tini Apps';
/** The public origin of the whole RunLumi site. Tini Apps lives under `basePath`. */
export const siteOrigin = 'https://runlumi.app';
export const basePath = '/apps';
/** The previous home, kept alive only to redirect old links (see src/worker.ts). */
export const legacyOrigin = 'https://tiniapps.runlumi.app';
export const parentName = 'RunLumi';
export const parentUrl = 'https://runlumi.app/';
export const tagline = 'Small offline-first apps for iPhone and Android. No ads or accounts. Anonymous usage statistics are optional.';
/** Public privacy and support contact. PUBLIC_SUPPORT_EMAIL overrides the committed value. */
export const supportEmail: string | null = import.meta.env.PUBLIC_SUPPORT_EMAIL?.trim() || contact.supportEmail.trim() || null;

/** Absolute public URL for a site path such as `/stillbell/privacy/`. */
export const absolute = (path = '/'): string => new URL(basePath + path, siteOrigin).toString();
