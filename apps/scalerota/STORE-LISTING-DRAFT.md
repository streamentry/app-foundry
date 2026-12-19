# ScaleRota store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted.**

## Identity

- Publisher: Tini Apps
- Home-screen name: ScaleRota
- App Store name: **Reptile Tracker: ScaleRota** (26 characters)
- Subtitle: Feeding, sheds & weight log (27 characters)
- Google Play short description: Log feeding, sheds, weights and enclosure care per animal
- Bundle / package ID: `app.runlumi.tiniapps.scalerota` (availability not checked)
- Category: Lifestyle (candidate; alternative Productivity)
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://runlumi.app/apps/scalerota/privacy/>
- Support: <https://runlumi.app/apps/scalerota/support/>
- Keyword hypotheses (unverified volume): reptile feeding tracker, snake feeding log, gecko, shed tracker, reptile weight
- 1.0.1 App Store keywords (99 chars, title/subtitle words removed): snake, gecko, python, lizard, bearded dragon,
  tortoise, turtle, chameleon, pet care, enclosure, vivarium, herp. Live text lives in `store.config.js`.

## Description draft

ScaleRota is a fast care log for reptile keepers. Every animal gets a roster tile with one-tap
Fed, Refused, Shed and Weigh buttons — log it the moment it happens, undo if you tapped the wrong one.

• Days since the last meal and the next feeding day from your own interval
• Refusals in a row, last shed and the days between recent sheds
• Weights in grams and length in cm, with the change since the last weigh-in
• Enclosure care: spot clean, full clean, substrate, water, bulb/UVB
• No account. Your records stay on your device.

ScaleRota Pro adds more animals, feeding-day reminders, CSV export and backup & restore.

ScaleRota is a record keeper. It does not give veterinary, health or husbandry advice and does not
suggest feeding schedules. If you're worried about your animal, contact a reptile veterinarian.

## In-app purchases (create before TestFlight / internal testing)

One subscription group "ScaleRota Pro", two auto-renewing subscriptions:

| Product ID | Period | Price hypothesis |
| --- | --- | --- |
| `app.runlumi.tiniapps.scalerota.pro.monthly` | 1 month | $1.99 |
| `app.runlumi.tiniapps.scalerota.pro.annual` | 1 year | $19.99 |

Play Console: create two subscription products with these IDs, each with one auto-renewing base plan
(the app uses the first offer token returned). No free trial configured.

## Data safety / privacy labels

- Apple: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none.
- Google Play: App activity (App interactions) and Device or other IDs. Collected, not shared, encrypted in transit,
  purpose Analytics. Can be turned off in Settings.
- The app sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to
  you, not used for tracking. Turn it off in Settings. Records stay on the device.
- Purchases are handled by Apple/Google; the app reads entitlement on-device only.

## Outstanding before submission (owner)

- [ ] Trademark / name search for "ScaleRota"; resolve overlap with the `reptile-feeding-log` idea.
- [x] Support contact set to hi@cjs.vn (`site/src/data/contact.json`) on 2026-12-04.
- [ ] Deploy the ScaleRota pages (`npm run site:deploy`).
- [ ] Create IAP products and test purchase, restore, cancel and lapse in sandbox on both stores.
- [ ] Screenshots (6.9" iPhone, 13" iPad, Android phone) from a real build with sample records.
- [ ] Device QA in `QA.md`, including VoiceOver/TalkBack, largest text size and Reduce Motion.
- [ ] Owner approval of icon, listing copy and price.
