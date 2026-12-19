# RigAtlas store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted.**

## Identity

- Publisher: Tini Apps
- Home-screen name: RigAtlas
- App Store name: **RV Maintenance: RigAtlas** (24 characters)
- Subtitle: Motorhome service & checklists (30 characters)
- Bundle / package ID: `app.runlumi.tiniapps.rigatlas` (availability not checked)
- Category: Travel (candidate; alternative Productivity)
- Age rating: 4+ / Everyone
- Privacy policy: <https://runlumi.app/apps/rigatlas/privacy/>
- Support: <https://runlumi.app/apps/rigatlas/support/>
- Keyword hypotheses (unverified volume): RV maintenance schedule, motorhome service log, travel trailer maintenance,
  generator hours, winterize checklist

## Description draft

RigAtlas keeps the service record for your motorhome, travel trailer, fifth wheel or camper van — on your phone,
with no account.

• Set your own intervals for each component in months, miles or kilometres, and generator or engine hours —
  RigAtlas shows whichever comes due first
• Log every service with the date, odometer and hour readings, shop or DIY, cost and the manual page you followed
• Keep odometer and generator-hour readings in one place; RigAtlas checks before a meter goes backwards
• Write your own de-winterize and winterize checklists, with optional starter items you can edit

RigAtlas Pro adds more rigs, date reminders, CSV export and backup & restore.

RigAtlas is a record keeper. Intervals come from you and your manuals; it does not provide manufacturer schedules,
read manuals, or certify that a rig is roadworthy or safe.

## In-app purchases (create before TestFlight / internal testing)

One subscription group "RigAtlas Pro", two auto-renewing subscriptions:

| Product ID | Period | Price hypothesis |
| --- | --- | --- |
| `app.runlumi.tiniapps.rigatlas.pro.monthly` | 1 month | $1.99 |
| `app.runlumi.tiniapps.rigatlas.pro.annual` | 1 year | $19.99 |

Play Console: create two subscription products with these IDs, each with one auto-renewing base plan
(the app uses the first offer token returned). No free trial configured.

## Data safety / privacy labels

- Apple: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none. Collection can be turned off in Settings.
- Google Play Data safety: App activity (App interactions) and Device or other IDs. Collected, not shared, encrypted in transit, purpose Analytics. Can be turned off in Settings.
- Sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to you, not used for tracking. Turn it off in Settings.
- Purchases are handled by Apple/Google; the app reads entitlement on-device only.

## Outstanding before submission (owner)

- [ ] Trademark / name search for "RigAtlas" and store-name availability.
- [x] Interstate-style shield replaced with a generic map-callout plate (icon) and rounded route tag (UI) on 2026-12-04; owner still to approve the icon.
- [ ] Resolve overlap with other vehicle-service ideas in the portfolio before release.
- [x] Support contact set to hi@cjs.vn (`site/src/data/contact.json`) on 2026-12-04.
- [ ] Deploy the RigAtlas pages (`npm run site:deploy`).
- [ ] Create IAP products and test purchase, restore, cancel and lapse in sandbox on both stores.
- [ ] Screenshots from a real build with sample records.
- [ ] Device QA in `QA.md`, including VoiceOver/TalkBack and largest text size.
- [ ] Owner approval of icon, listing copy, starter checklist wording and price.
