# CertOak store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted.**

## Identity

- Publisher: Tini Apps
- Home-screen name: CertOak
- App Store name: **IT Cert & CPE Tracker: CertOak** (30 characters)
- Subtitle: Renewal dates & learning log (28 characters)
- Bundle / package ID: `app.runlumi.tiniapps.certoak` (availability not checked)
- Category: Productivity (candidate; alternative Education)
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://runlumi.app/apps/certoak/privacy/>
- Support: <https://runlumi.app/apps/certoak/support/>
- Keyword hypotheses (unverified volume): IT certification renewal tracker, CPE tracker, CE credits log,
  continuing education log, certification expiry reminder
- Google Play short description: Track IT certification cycles, CPE credits and evidence on your phone.

## Description draft

CertOak keeps your IT certification renewals in one place: the cycle dates, the continuing-education credits
you need, and every course, webinar and conference you have logged against them.

• A cycle dial for each certification: credits logged against time elapsed
• Days left, credits remaining and the pace per month you need to finish on time
• An evidence ledger: date, activity, provider, category, credits and a certificate number or link
• Mark entries as submitted to your issuer once you have reported them
• Start the next cycle when you renew — earlier cycles and their entries are kept
• No account. Your records stay on your device.

CertOak Pro adds more certifications, reminders before cycle ends and fee dates (and when your pace slips),
a CSV evidence ledger export, and backup & restore.

CertOak is a personal record keeper. Requirements, dates and credit amounts are what you enter. It does not
connect to any certification body, cannot tell you whether credits were accepted, and is not a compliance
certificate. Not affiliated with any certification issuer.

## In-app purchases (create before TestFlight / internal testing)

One subscription group "CertOak Pro", two auto-renewing subscriptions:

| Product ID | Period | Price hypothesis |
| --- | --- | --- |
| `app.runlumi.tiniapps.certoak.pro.monthly` | 1 month | $1.99 |
| `app.runlumi.tiniapps.certoak.pro.annual` | 1 year | $19.99 |

Play Console: create two subscription products with these IDs, each with one auto-renewing base plan.
No free trial configured.

## Data safety / privacy labels

- Apple: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none.
- Google Play Data safety: App activity: App interactions; Device or other IDs. Collected, not shared, encrypted in transit, purpose Analytics. Can be turned off in Settings.
- Usage statistics: the app sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to you, not used for tracking. On until turned off in Settings (docs/TELEMETRY.md). Records stay on the device.
- Purchases are handled by Apple/Google; the app reads entitlement on-device only.

## Outstanding before submission (owner)

- [ ] Trademark / name search for "CertOak"; resolve overlap with CredRota (AGENTS.md).
- [ ] Keep screenshot sample data generic (no issuer trademarks).
- [x] Support contact set to hi@cjs.vn (`site/src/data/contact.json`) on 2026-12-04.
- [ ] Deploy the CertOak pages (`npm run site:deploy`).
- [ ] Create IAP products and test purchase, restore, cancel and lapse in sandbox on both stores.
- [ ] Screenshots (6.9" iPhone, 13" iPad, Android phone) from a real build with sample records.
- [ ] Device QA in `QA.md`, including VoiceOver/TalkBack and largest text size.
- [ ] Owner approval of icon, listing copy and price.
