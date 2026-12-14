# Acrefolio store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted.**

## Identity

- Publisher: Tini Apps
- Home-screen name: Acrefolio
- App Store name: **Septic & Well Log: Acrefolio** (28 characters)
- Subtitle: Home service & upkeep dates (27 characters)
- Bundle / package ID: `app.runlumi.tiniapps.acrefolio` (availability not checked)
- Category: Productivity (candidate; alternative Lifestyle)
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://tiniapps.runlumi.app/acrefolio/privacy/>
- Support: <https://tiniapps.runlumi.app/acrefolio/support/>
- Keyword hypotheses (unverified volume; 1.0.1 drops title words): tank, pump out, propane, generator, sump pump, water softener, maintenance, reminder, rural, inspection

## Description draft

Acrefolio keeps the service history for the systems behind a rural home — septic tank, private well,
propane, generator, sump pump and water softener — in one place on your phone.

• See what's overdue and what's due in the next 30 days at a glance
• Log every pump-out, test and repair with date, contractor, cost and notes
• Set your own repeat interval or next date for each system
• No account. Your records stay on your device.

Acrefolio Pro adds more systems, due-date reminders, CSV export for buyers and inspectors, and
backup & restore.

Acrefolio is a record keeper. It does not give water-safety, health or code-compliance advice.

## In-app purchases (create before TestFlight / internal testing)

One subscription group "Acrefolio Pro", two auto-renewing subscriptions:

| Product ID | Period | Price hypothesis |
| --- | --- | --- |
| `app.runlumi.tiniapps.acrefolio.pro.monthly` | 1 month | $1.99 |
| `app.runlumi.tiniapps.acrefolio.pro.annual` | 1 year | $19.99 |

Play Console: create two subscription products with these IDs, each with one auto-renewing base plan
(the app uses the first offer token returned). No free trial configured; add one deliberately if desired.

## Data safety / privacy labels

- Apple: Data Not Collected. No tracking.
- Google Play: no data collected or shared; data is not encrypted in transit because none is transmitted.
- Purchases are handled by Apple/Google; the app reads entitlement on-device only.

## Outstanding before submission (owner)

- [ ] Trademark / name search for "Acrefolio" and store-name availability.
- [x] Support contact set to hi@cjs.vn (`site/src/data/contact.json`) on 2026-12-04.
- [ ] Deploy the Acrefolio pages (`npm run site:deploy`).
- [ ] Create IAP products and test purchase, restore, cancel and lapse in sandbox on both stores.
- [ ] Screenshots (6.9" iPhone, 13" iPad, Android phone) from a real build with sample records.
- [ ] Device QA in `QA.md`, including VoiceOver/TalkBack and largest text size.
- [ ] Owner approval of icon, listing copy and price.
