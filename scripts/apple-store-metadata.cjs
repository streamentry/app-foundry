/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// Shared App Store metadata for the Tini Apps cohort, used by each app's store.config.js (EAS Metadata).
// The App Review contact name and phone are personal data: they come from the environment, never the repo.
const fs = require('node:fs');
const path = require('node:path');

const SITE = 'https://runlumi.app/apps';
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

/**
 * Every Foundry app sends anonymous usage statistics (AGENTS.md "Usage telemetry", owner decision
 * 2026-12-19, docs/TELEMETRY.md). The review notes always say so, in this wording, and a listing or
 * services answer that still claims the opposite is refused.
 */
const USAGE_STATISTICS =
  'Anonymous usage statistics: app opens, session length and feature counts, sent encrypted to our own server (telemetry.runlumi.app) with a random install ID. Not linked to the user, not used for tracking, never any content the user enters. On by default; Settings > Share anonymous usage statistics turns it off. The app works fully offline.';

/** English claims that became false when usage statistics were turned on. */
const FALSE_CLAIMS = [
  /no network requests/i,
  /makes no network/i,
  /no network (access|calls)/i,
  /\bno\b(?![^.]{0,80}third[- ]party)[^.]{0,80}\banalytics\b/i,
  /\bno telemetry\b/i,
  /data not collected/i,
  /collects no data/i,
  /does not collect (any )?data/i,
  /nothing leaves (your|the|this) (phone|device)/i,
  /no data leaves/i,
];

function refuseFalseClaims(name, field, text) {
  if (typeof text !== 'string') return;
  for (const claim of FALSE_CLAIMS) {
    if (claim.test(text)) {
      throw new Error(`${name}: ${field} says "${text.match(claim)[0]}", but the app sends anonymous usage statistics (docs/TELEMETRY.md).`);
    }
  }
}

/** Guideline 3.1.2: auto-renewing subscriptions need price, length and links to terms and privacy in the listing. */
const SUBSCRIPTION_PRICES = ['$1.99', '$19.99'];
/** Terms of Use for every Tini App. It incorporates Apple's standard EULA for App Store licences. */
const TERMS_URL = `${SITE}/terms/`;

function subscriptionTerms(app) {
  return [
    `${app.name} Pro is an optional auto-renewable subscription: ${SUBSCRIPTION_PRICES[0]} per month or ${SUBSCRIPTION_PRICES[1]} per year (or the local equivalent shown in the app). Payment is charged to your Apple Account and renews automatically unless cancelled at least 24 hours before the end of the current period. Manage or cancel in your App Store account settings.`,
    `Terms of Use: ${TERMS_URL}`,
    `Privacy: ${SITE}/${app.slug}/privacy/`,
  ].join('\n');
}

/** The app's in-app languages, read from the iOS CFBundleLocalizations in its app.json; 1 when it lists none. */
function uiLanguageCount(dir) {
  try {
    const plist = JSON.parse(fs.readFileSync(path.join(dir, 'app.json'), 'utf8')).expo?.ios?.infoPlist ?? {};
    const tags = plist.CFBundleLocalizations;
    return Array.isArray(tags) && tags.length > 0 ? tags.length : 1;
  } catch {
    return 1;
  }
}

/** Guideline 2.1 item 5. Says "English only" only when the build really ships one language. */
function regionalAnswer(app) {
  const count = app.dir ? uiLanguageCount(app.dir) : 1;
  return count > 1
    ? `5. Regional differences: none. The app works the same in every region where it is available. Its interface follows the device language (${count} languages; English when the device language is not one of them).`
    : '5. Regional differences: none. The app works the same in every region where it is available (English only).';
}

/**
 * Free apps that set `purpose` answer the numbered Guideline 2.1 "Information Needed" questions (2–7) up front.
 * Item 1, the screen recording from a physical device, is attached by a person in App Store Connect.
 */
function freeReviewNotes(app) {
  if (!app.audience) throw new Error(`${app.name}: set audience with purpose for the App Review notes.`);
  refuseFalseClaims(app.name, 'services', app.services);
  const services = [
    app.services ??
      [
        'There is no account, login, advertising, AI service or payment processor.',
        app.reminders ? 'Reminders are local notifications, requested only when the user turns a reminder on.' : 'The app uses no notifications.',
      ].join(' '),
    USAGE_STATISTICS,
  ].join(' ');
  return [
    `2. Purpose and audience: ${app.purpose} Audience: ${app.audience}`,
    `3. How to use it: no login, account or sample data is needed. ${app.tryIt.charAt(0).toUpperCase()}${app.tryIt.slice(1)}`,
    `4. External services: ${services}`,
    regionalAnswer(app),
    `6. Regulated industry or third-party material: ${app.regulated ?? 'not applicable. The app does not provide a regulated service, certify anything, or include third-party protected material.'}`,
    `7. In-App Purchase: none. ${app.name} is free with no in-app purchases, subscriptions or ads.`,
  ].join('\n\n');
}

function reviewNotes(app) {
  if (app.free && app.purpose) return freeReviewNotes(app);
  if (app.free) {
    return [
      `${app.name} is a free offline record keeper. There is no account, login or in-app purchase: records are stored only on the device, so no demo account is needed.`,
      `To try it: ${app.tryIt}`,
      app.reminders
        ? 'Reminders are local notifications, requested only when the user turns a reminder on.'
        : 'The app uses no notifications.',
      USAGE_STATISTICS,
    ].join('\n\n');
  }
  return [
    `${app.name} is an offline record keeper. There is no account or login: records are stored only on the device, so no demo account is needed.`,
    `To try it: ${app.tryIt}`,
    `The free plan keeps one ${app.assetNoun} with unlimited history. Adding a second ${app.assetNoun}, or opening Settings > See ${app.name} Pro, shows the paywall with the two auto-renewable subscriptions (${app.name} Pro monthly and annual) sold through StoreKit. Restore purchases, Terms of use (Apple standard EULA) and Privacy links are on that screen.`,
    'Reminders are local notifications requested only when the user turns on a reminder in Pro. Network use is limited to StoreKit and the usage statistics below.',
    USAGE_STATISTICS,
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
 * @param {string} [app.releaseNotes] "What's New" text; sent only for versions after 1.0.0
 * @param {string} [app.purpose]     free apps: what it does and why; turns on the numbered 2.1 answers
 * @param {string} [app.audience]    free apps with purpose: who it is for
 * @param {string} [app.services]    free apps with purpose: answer 4 (external services) when the default does not fit
 * @param {string} [app.regulated]   free apps with purpose: answer 6 when the generic one does not fit
 */
/** The App Store version string comes from the app's own app.json (expo.version), so a listing never targets a live version. */
function appVersion(dir) {
  const version = JSON.parse(fs.readFileSync(path.join(dir, 'app.json'), 'utf8')).expo?.version;
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`${dir}: app.json expo.version is missing or not x.y.z.`);
  return version;
}

/**
 * Optional translated listings: `app.locales` maps an App Store Connect locale (for example `de-DE`) to its own
 * title, subtitle, promoText, description, keywords and, for updates, releaseNotes. URLs and screenshots are shared
 * with en-US. Lengths are checked like en-US. A paid app's locale must also carry `subscriptionTerms`: its own
 * translation of the English terms, with the same two prices, the Terms of Use link and the app's privacy link. A paid
 * app without them is refused, so a translated listing never drops the subscription disclosure.
 */
function translatedTerms(app, locale, l) {
  if (app.free) return null;
  const terms = l.subscriptionTerms;
  if (typeof terms !== 'string' || !terms.trim()) {
    throw new Error(`${app.name} ${locale}: paid apps need translated subscriptionTerms for each locale.`);
  }
  for (const required of [...SUBSCRIPTION_PRICES, TERMS_URL, `${SITE}/${app.slug}/privacy/`]) {
    if (!terms.includes(required)) throw new Error(`${app.name} ${locale}: subscriptionTerms must include ${required}.`);
  }
  return terms;
}

function localizedInfo(app, base, update) {
  const out = {};
  for (const [locale, l] of Object.entries(app.locales ?? {})) {
    for (const field of ['title', 'subtitle', 'promoText', 'description']) {
      if (typeof l[field] !== 'string' || !l[field].trim()) throw new Error(`${app.name} ${locale}: ${field} is missing.`);
    }
    for (const [field, max] of [['title', 30], ['subtitle', 30], ['promoText', 170], ['description', 4000]]) {
      if (l[field].length > max) throw new Error(`${app.name} ${locale}: ${field} is longer than ${max} characters.`);
    }
    if (!Array.isArray(l.keywords) || l.keywords.join(',').length > 100) throw new Error(`${app.name} ${locale}: keywords are missing or longer than 100 characters.`);
    if (update && !l.releaseNotes) throw new Error(`${app.name} ${locale}: version needs releaseNotes (What's New).`);
    if (l.releaseNotes && l.releaseNotes.length > 4000) throw new Error(`${app.name} ${locale}: releaseNotes is longer than 4000 characters.`);
    const terms = translatedTerms(app, locale, l);
    const description = terms ? `${l.description}\n\n${terms}` : l.description;
    if (description.length > 4000) throw new Error(`${app.name} ${locale}: description with terms is longer than 4000 characters.`);
    out[locale] = {
      ...base,
      title: l.title,
      subtitle: l.subtitle,
      description,
      keywords: l.keywords,
      promoText: l.promoText,
      ...(update ? { releaseNotes: l.releaseNotes } : {}),
    };
  }
  return out;
}

function appleMetadata(app) {
  for (const field of ['description', 'promoText', 'releaseNotes', 'purpose']) refuseFalseClaims(app.name, field, app[field]);
  for (const [locale, l] of Object.entries(app.locales ?? {})) {
    for (const field of ['description', 'promoText', 'releaseNotes']) refuseFalseClaims(`${app.name} ${locale}`, field, l[field]);
  }
  const keywords = app.keywords.join(',');
  if (keywords.length > 100) throw new Error(`${app.name}: keywords are ${keywords.length} characters (max 100).`);
  for (const [field, max] of [['title', 30], ['subtitle', 30], ['promoText', 170]]) {
    if (app[field].length > max) throw new Error(`${app.name}: ${field} is longer than ${max} characters.`);
  }
  const version = appVersion(app.dir);
  const update = version !== '1.0.0';
  if (update && !app.releaseNotes) throw new Error(`${app.name}: version ${version} needs releaseNotes (What's New).`);
  if (app.releaseNotes && app.releaseNotes.length > 4000) throw new Error(`${app.name}: releaseNotes is longer than 4000 characters.`);
  const shared = {
    marketingUrl: `${SITE}/${app.slug}/`,
    supportUrl: `${SITE}/${app.slug}/support/`,
    privacyPolicyUrl: `${SITE}/${app.slug}/privacy/`,
    screenshots: screenshots(app.dir),
  };
  return {
    configVersion: 0,
    apple: {
      version,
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
          ...(update ? { releaseNotes: app.releaseNotes } : {}),
          ...shared,
        },
        ...localizedInfo(app, shared, update),
      },
    },
  };
}

module.exports = { appleMetadata, ADVISORY_NONE, USAGE_STATISTICS, FALSE_CLAIMS };
