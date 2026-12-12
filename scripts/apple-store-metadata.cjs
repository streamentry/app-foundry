/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// Shared App Store metadata for the Tini Apps cohort, used by each app's store.config.js (EAS Metadata).
// The App Review contact name and phone are personal data: they come from the environment, never the repo.
const fs = require('node:fs');
const path = require('node:path');

const SITE = 'https://tiniapps.runlumi.app';
const REVIEW_EMAIL = 'hi@cjs.vn';

/**
 * Age-rating questionnaire answers for an offline record keeper: nothing objectionable, no web, no chat.
 * Not sent by `eas metadata:push`: eas-cli 27.11 omits the newer required `socialMedia` answer, so App Store
 * Connect rejects its update. Apply these answers (plus socialMedia, datingAndRelationships and
 * sharedLocation: false) in App Store Connect instead.
 */
const ADVISORY_NONE = {
  alcoholTobaccoOrDrugUseOrReferences: 'NONE',
  contests: 'NONE',
  gamblingSimulated: 'NONE',
  gunsOrOtherWeapons: 'NONE',
  horrorOrFearThemes: 'NONE',
  matureOrSuggestiveThemes: 'NONE',
  medicalOrTreatmentInformation: 'NONE',
  profanityOrCrudeHumor: 'NONE',
  sexualContentGraphicAndNudity: 'NONE',
  sexualContentOrNudity: 'NONE',
  violenceCartoonOrFantasy: 'NONE',
  violenceRealistic: 'NONE',
  violenceRealisticProlongedGraphicOrSadistic: 'NONE',
  gambling: false,
  unrestrictedWebAccess: false,
  kidsAgeBand: null,
  ageRatingOverride: 'NONE',
  koreaAgeRatingOverride: 'NONE',
  lootBox: false,
  advertising: false,
  ageAssurance: false,
  healthOrWellnessTopics: false,
  messagingAndChat: false,
  parentalControls: false,
  userGeneratedContent: false,
};

function reviewContact() {
  const firstName = process.env.ASC_REVIEW_FIRST_NAME;
  const lastName = process.env.ASC_REVIEW_LAST_NAME;
  const phone = process.env.ASC_REVIEW_PHONE;
  if (!firstName || !lastName || !phone) {
    throw new Error('Set ASC_REVIEW_FIRST_NAME, ASC_REVIEW_LAST_NAME and ASC_REVIEW_PHONE before running eas metadata:push.');
  }
  return { firstName, lastName, phone, email: REVIEW_EMAIL };
}

/** Lists store screenshots in store/screenshots/<displayType>/ (sorted by file name), relative to the app. */
function screenshots(appDir) {
  const root = path.join(appDir, 'store', 'screenshots');
  if (!fs.existsSync(root)) return undefined;
  const byType = {};
  for (const type of fs.readdirSync(root).sort()) {
    const dir = path.join(root, type);
    if (!fs.statSync(dir).isDirectory()) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
    if (files.length) byType[type] = files.map((f) => `store/screenshots/${type}/${f}`);
  }
  return Object.keys(byType).length ? byType : undefined;
}

/** Guideline 3.1.2: auto-renewing subscriptions need price, length and links to terms and privacy in the listing. */
function subscriptionTerms(app) {
  return [
    `${app.name} Pro is an optional auto-renewable subscription: $1.99 per month or $19.99 per year (or the local equivalent shown in the app). Payment is charged to your Apple Account and renews automatically unless cancelled at least 24 hours before the end of the current period. Manage or cancel in your App Store account settings.`,
    'Terms of Use: https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
    `Privacy: ${SITE}/${app.slug}/privacy/`,
  ].join('\n');
}

/**
 * Free apps answer the numbered Guideline 2.1 "Information Needed" questions (2–7) directly, so the same text
 * can go in the App Review notes and the Resolution Center reply. Item 1, the screen recording from a
 * physical device, is attached by a person in App Store Connect.
 */
function freeReviewNotes(app) {
  if (!app.purpose || !app.audience) throw new Error(`${app.name}: set purpose and audience for the App Review notes.`);
  const services = [
    'None. There is no account, login, server, analytics, advertising, AI service or payment processor, and the app makes no network requests.',
    'Records are stored only on the device. Sharing a PDF, CSV or backup file goes through the iOS share sheet, chosen by the user. The Privacy and Support links in Settings open in Safari.',
    app.reminders ? 'Reminders are local notifications, requested only when the user turns a reminder on.' : 'The app uses no notifications.',
  ].join(' ');
  return [
    `2. Purpose and audience: ${app.purpose} Audience: ${app.audience}`,
    `3. How to use it: no login, account or sample data is needed. ${app.tryIt.charAt(0).toUpperCase()}${app.tryIt.slice(1)}`,
    `4. External services: ${services}`,
    '5. Regional differences: none. The app works the same in every region where it is available (English only).',
    `6. Regulated industry or third-party material: ${app.regulated ?? `not applicable. ${app.name} is a record keeper for the user's own entries; it does not provide a regulated service, certify anything, or include third-party protected material.`}`,
    `7. In-App Purchase: none. ${app.name} is free with no in-app purchases, subscriptions or ads.`,
  ].join('\n\n');
}

function reviewNotes(app) {
  if (app.free) return freeReviewNotes(app);
  return [
    `${app.name} is an offline record keeper. There is no account, login or server: records are stored only on the device, so no demo account is needed.`,
    `To try it: ${app.tryIt}`,
    `The free plan keeps one ${app.assetNoun} with unlimited history. Adding a second ${app.assetNoun}, or opening Settings > See ${app.name} Pro, shows the paywall with the two auto-renewable subscriptions (${app.name} Pro monthly and annual) sold through StoreKit. Restore purchases, Terms of use (Apple standard EULA) and Privacy links are on that screen.`,
    'Reminders are local notifications requested only when the user turns on a reminder in Pro. The app makes no network requests apart from StoreKit.',
  ].join('\n\n');
}

/**
 * @param {object} app
 * @param {string} app.slug          site path segment, e.g. "acrefolio"
 * @param {string} app.dir           the app folder (__dirname of store.config.js)
 * @param {string} app.name          home-screen name
 * @param {string} app.title         App Store name (<= 30)
 * @param {string} app.subtitle      (<= 30)
 * @param {string} app.description
 * @param {string} app.promoText     (<= 170)
 * @param {string[]} app.keywords    joined length <= 100
 * @param {string[]} app.categories  primary first
 * @param {string} [app.assetNoun]   what the free plan's single slot holds (subscription apps only)
 * @param {boolean} [app.free]       free app: no subscription terms or paywall review notes
 * @param {boolean} [app.reminders]  free app uses local notifications
 * @param {string} app.tryIt         one sentence for the reviewer
 * @param {string} [app.purpose]     free apps: what the app does, the problem it solves and its value
 * @param {string} [app.audience]    free apps: who it is for
 * @param {string} [app.regulated]   free apps: answer for regulated industries, when the generic one does not fit
 */
function appleMetadata(app) {
  const keywords = app.keywords.join(',');
  if (keywords.length > 100) throw new Error(`${app.name}: keywords are ${keywords.length} characters (max 100).`);
  for (const [field, max] of [['title', 30], ['subtitle', 30], ['promoText', 170]]) {
    if (app[field].length > max) throw new Error(`${app.name}: ${field} is longer than ${max} characters.`);
  }
  return {
    configVersion: 0,
    apple: {
      version: '1.0.0',
      copyright: `${new Date().getFullYear()} Cloudjet Solutions Pte. Ltd.`,
      categories: app.categories,
      release: { automaticRelease: true, phasedRelease: false },
      review: { ...reviewContact(), demoRequired: false, notes: reviewNotes(app) },
      info: {
        'en-US': {
          title: app.title,
          subtitle: app.subtitle,
          description: app.free ? app.description : `${app.description}\n\n${subscriptionTerms(app)}`,
          keywords: app.keywords,
          promoText: app.promoText,
          marketingUrl: `${SITE}/${app.slug}/`,
          supportUrl: `${SITE}/${app.slug}/support/`,
          privacyPolicyUrl: `${SITE}/${app.slug}/privacy/`,
          screenshots: screenshots(app.dir),
        },
      },
    },
  };
}

module.exports = { appleMetadata, ADVISORY_NONE };
