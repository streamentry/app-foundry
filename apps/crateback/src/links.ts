const SITE = 'https://runlumi.app/apps';

/** Public pages. The app's own two are in site/src/pages/crateback. */
export const LINKS = {
  terms: `${SITE}/terms/`,
  sharedPrivacy: `${SITE}/privacy/`,
  privacy: `${SITE}/crateback/privacy/`,
  support: `${SITE}/crateback/support/`,
} as const;
