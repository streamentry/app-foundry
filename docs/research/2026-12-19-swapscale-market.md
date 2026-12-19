# Swapscale market check: `unit converter` (2026-12-19)

Gate B1 of the app-foundry build cycle for ASO cohort rank 6 ([offline ASO top 20](2026-12-13-offline-aso-top20.md),
keyword `unit converter`, secondary `convert units`, `metric converter`). Status: **desk research only**. Search
popularity is still not measured, and no competitor was installed or timed on a device.

## Closest competitors

| App (store) | Price model | What the listing or reviews show |
| --- | --- | --- |
| Unit Converter – Best Unit App (iOS, Alan Mrvica) | Free with ads, subscription | Reviews summarised on chrome-stats: ads cover the input keys and number pad, the subscription feels overpriced, some ads are inappropriate. |
| CalConvert (iOS) | Free with ads, subscription | Reviews summarised on justuseapp: the free version got harder to use as ads increased; conversions that used to be free moved behind the subscription; ads cause accidental taps. |
| Unit Converter – Convert all (iOS) | Free with ads | Reviews: ads make it hard to reach the converter itself. |
| Unit Convert (iOS, id1590954132) | Free, ads removed by subscription | Listing: "ad-free experience available with subscription". |
| All-In-One Unit Converter / ClevCalc (Android) | Free with ads | Reviews summarised on chrome-stats and grand-screen: frequent ads; ClevCalc asks for 7 permissions. |

Also seen: newer "offline" converters (Unit Converter: Offline, Units Expert at $1.99) with few or no ratings, and
Unit Converter Ultimate (Android, open source, last updated 2021).

## Top complaints (1–3★)

1. Ads on top of the input, full-screen interstitials, accidental ad taps.
2. Subscriptions that lock conversions that used to be free.
3. Category → unit → unit → type → read flows that take several screens; results shown one at a time.
4. Old-looking layouts that do not follow dark mode or large text.

## How Swapscale will be better (buildable now)

- **Core task:** the result is live as you type on a built-in keypad (no system keyboard covering the screen), and
  a "ladder" under the result shows the value in **every** unit of the category at once, so a cook or traveller
  reads the answer without picking a second unit. One tap swaps the direction. Each category remembers the last pair.
- **Design:** one screen, icon-led category rail, two plates with a swap disc, light and dark, Dynamic Type,
  VoiceOver/TalkBack labels, 34 languages with locale-correct decimal marks.
- **Speed and trust:** no ads, no account, no network, no permissions; exact unit definitions (inch = 25.4 mm,
  pound = 0.45359237 kg, US gallon = 3.785411784 L) with tests; honest edge states (below absolute zero, a zero fuel
  value that has no conversion).

What we will not claim: currency conversion (needs live rates and a network), "most accurate", or any calibration.

## Unverified

- Search popularity for `unit converter` and the Google Play results for it.
- Competitor launch times and current ad load (not measured on a device).
- Review summaries above come from third-party aggregators, not from the stores directly.

Sources: App Store listings found by web search on 2026-12-19 (apps.apple.com ids 6758582848, 6757680122,
1590954132, 6758969245, 379646417); chrome-stats.com (id623691968, id417794697, com.gvapps.unitconverter);
justuseapp.com (CalConvert reviews); grand-screen.com (ClevCalc); apps.appfollow.io (Unit Converter Ultimate).
