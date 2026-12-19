# HullLedger store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted.**

## Identity

- Publisher: Tini Apps
- Home-screen name: HullLedger
- App Store name: **Boat Maintenance: HullLedger** (28 characters)
- Subtitle: Marine service & safety log (27 characters)
- Google Play short description: Boat service by months or engine hours, plus equipment expiry dates.
- Bundle / package ID: `app.runlumi.tiniapps.hullledger` (availability not checked)
- Category: Productivity (candidate; alternative Sports)
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://runlumi.app/apps/hullledger/privacy/>
- Support: <https://runlumi.app/apps/hullledger/support/>
- Keyword hypotheses (unverified volume): boat maintenance log, engine hours, marine service, flare expiry, boat log

Note: "safety log" in the subtitle means a log of safety-equipment dates. The description keeps the
"not a certification or compliance tool" sentence; a reviewer may still read "safety" as a claim — owner to decide.

## Description draft

HullLedger keeps your boat's upkeep in one ledger on your phone: service by months or engine hours, the hour
meter, and the expiry dates on your flares, extinguisher, beacon battery and documents.

• Set your own interval for each service item — months, engine hours, or both. HullLedger flags whichever
  comes first.
• Log each oil change, impeller or anode swap with date, engine hours, DIY or yard, cost and notes.
• Keep the hour meter honest: readings can't go backwards unless you confirm the meter was replaced.
• Track the expiry dates you copy from flares, extinguishers, EPIRB/PLB batteries, life-jacket cartridges,
  registration and insurance.
• Keep your own launch-prep list and clear the ticks each season.
• No account. Your records stay on your device.

HullLedger Pro adds more vessels, reminders before service and expiry dates, CSV export for a buyer, surveyor or
mechanic, and backup & restore.

HullLedger is a record keeper. It is not a safety certification, inspection or regulatory compliance tool, and it
does not tell you whether a boat or its equipment is safe, approved or compliant. Intervals and expiry dates come
only from you.

## In-app purchases (create before TestFlight / internal testing)

One subscription group "HullLedger Pro", two auto-renewing subscriptions:

| Product ID | Period | Price hypothesis |
| --- | --- | --- |
| `app.runlumi.tiniapps.hullledger.pro.monthly` | 1 month | $1.99 |
| `app.runlumi.tiniapps.hullledger.pro.annual` | 1 year | $19.99 |

Play Console: create two subscription products with these IDs, each with one auto-renewing base plan (the app
uses the first offer token returned). No free trial configured; add one deliberately if desired.

## Data safety / privacy labels

- Apple: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none. Collection can be turned off in Settings.
- Google Play Data safety: App activity (App interactions) and Device or other IDs. Collected, not shared, encrypted in transit, purpose Analytics. Can be turned off in Settings.
- Sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to you, not used for tracking. Turn it off in Settings.
- Purchases are handled by Apple/Google; the app reads entitlement on-device only.

## Outstanding before submission (owner)

- [ ] Trademark / name search for "HullLedger" and store-name availability.
- [ ] Decide on "safety log" in the subtitle (see note above).
- [ ] Add the workspace to `package-lock.json` with a root install; review the lockfile diff.
- [x] Support contact set to hi@cjs.vn (`site/src/data/contact.json`) on 2026-12-04.
- [ ] Deploy the HullLedger pages (`npm run site:deploy`).
- [ ] Create IAP products and test purchase, restore, cancel and lapse in sandbox on both stores.
- [ ] Screenshots (6.9" iPhone, 13" iPad, Android phone) from a real build with sample records.
- [ ] Device QA in `QA.md`, including VoiceOver/TalkBack and largest text size.
- [ ] Owner approval of icon, listing copy and price.
