# CoilNote store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted. Free app.**

## Identity

- Publisher: Tini Apps
- Home-screen name: CoilNote
- App Store name: **CoilNote: HVAC Readings Log** (27 characters)
- Subtitle: Superheat, subcooling, split (28 characters)
- Bundle / package ID: `app.runlumi.tiniapps.coilnote` (availability not checked)
- Category: Utilities (candidate; alternative Productivity)
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://runlumi.app/apps/coilnote/privacy/>
- Support: <https://runlumi.app/apps/coilnote/support/>
- Keyword hypotheses (unverified volume): hvac, superheat, subcooling, refrigeration, technician, service, readings,
  delta t, temperature split, log
- Google Play short description: HVAC service readings with superheat, subcooling and split, kept per unit.

## Promo text (154 characters)

Enter six temperatures at the unit. CoilNote shows superheat, subcooling and temperature split with the working, then keeps each visit's history per unit.

## Description draft

CoilNote is a field notebook for HVAC service readings. Type the numbers you already read at the unit and it does the
subtraction, showing the formula and the values it used.

• Low side: suction saturation and suction line temps give superheat
• High side: liquid saturation and liquid line temps give subcooling
• Air side: return and supply air temps give the temperature split
• Set your own targets and tolerances per unit, taken from the equipment manufacturer; each result says WITHIN
  TARGET, HIGH, LOW or NO TARGET SET
• Every unit keeps its visit history, so the next visit starts with a baseline
• Units grouped by customer site, with make, model, serial, refrigerant label, metering device and filter size
• Large readouts, a decimal keypad and high contrast for bright sun and dark attics
• Fahrenheit or Celsius, shared as plain text, exported to CSV, backed up and restored
• Free. No account. Your records stay on your device.

CoilNote records the temperatures you enter and does arithmetic on them. It has no pressure-temperature data, does not
suggest a charge and does not diagnose a system. Targets are the values you enter. Always follow the equipment
manufacturer's instructions and your own training.

## Purchases

None. The app is free with no in-app purchases, accounts or ads. Any later monetization is a separate human decision
after months of store analytics (see `AGENTS.md`).

## Data safety / privacy labels

- Apple: Data Not Linked to You: Usage Data (Product Interaction) and Identifiers (Device ID), purpose Analytics. Data
  Used to Track You: none. No notifications.
- Google Play: App activity (App interactions) and Device or other IDs, collected, not shared, encrypted in transit,
  purpose Analytics; can be turned off in Settings. No permissions requested.
- The app sends anonymous usage statistics (app opens, session length, feature counts) to our own server, not linked to
  the user and not used for tracking. Settings turns it off.

## Review notes

Free offline record keeper. No account, so no demo account. It sends anonymous usage statistics, which Settings turns off. To try it: add a unit, open it, tap New check
and enter suction sat, suction line, liquid sat, liquid line, return and supply air temps.

## Outstanding before submission (owner)

- [ ] Trademark and App Store name search for "CoilNote".
- [ ] Keep screenshot sample data generic (no real customers, no brand names).
- [ ] Deploy the CoilNote pages (`npm run site:deploy`).
- [ ] Convert `assets/icon.svg` and `assets/icon-adaptive-foreground.svg` to PNG and review them at launcher sizes.
- [ ] Screenshots (6.9" iPhone, 13" iPad, Android phone) from a real build with sample units.
- [ ] Device QA in `QA.md` including VoiceOver/TalkBack, largest text, 300-unit performance run.
- [ ] Owner approval of icon, listing copy and name.
