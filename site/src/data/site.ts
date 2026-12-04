import contact from './contact.json';

export const siteName = 'Tini Apps';
export const siteOrigin = 'https://tiniapps.runlumi.app';
/** Public privacy and support contact. PUBLIC_SUPPORT_EMAIL overrides the committed value. */
export const supportEmail: string | null = import.meta.env.PUBLIC_SUPPORT_EMAIL?.trim() || contact.supportEmail.trim() || null;
