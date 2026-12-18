# DeskBreak · MOB-114 · first-use design

A quiet desk by a sunny window. A remote or open-office worker should start a 60-second seated break with one tap, get a usable first cue within three seconds on a supported phone, and silence a meeting in two taps. Targets remain unmeasured on devices. Stop expansion if reminders are unwelcome or any movement causes discomfort.

Use deep spruce on warm paper, coral knitwear, an ochre sun and a pale mint room. The desk scene is made of original geometric layers. The same figure shows the active body area, paired with plain-language directions. The illustration is a cue, never a measurement of joint angles. Use platform serif headings, system controls, scalable text, touch targets at least 48 logical units and a single-column reading order. No score, streak penalty, rating interruption or forced tutorial. Use calm progress, optional taps at transitions, static art under reduced motion and a visible pause action. Aim for under 50 MB base download and 60 fps on midrange hardware. Measure before release.

## Why a separate trial

Stillbell is a meditation timer. A desk worker needs a different recurring action, a short movement sequence plus control over interruptions. Compare US iPhone listings checked 2026-12-18. [DeskStretch](https://apps.apple.com/us/app/id6787983924) already has offline animation and work hours. [deskmo](https://apps.apple.com/us/app/id6828071707) distinguishes home and office. [Stand Up!](https://apps.apple.com/us/app/id828244687) includes flexible intervals and pausing. [Stretch Reminder & Desk Breaks](https://apps.apple.com/us/app/id6761479031) offers short step-by-step cues. Free alternative is a repeating phone alarm. Grossing rank, low-star complaint frequency, search traffic, retention and age fit are unknown. The [market comparison](docs/market-comparison.md) (store listings checked 2026-12-18, no hands-on tests) supports a narrow claim only: DeskBreak is the one free option with every guided break unlocked and no ads, account, tracking or purchases, and the only one with a one-tap meeting pause and lunch mute. It is behind on exercise count, languages and Apple Watch. A timed task comparison on devices is still owed. Test “desk stretch reminder” with “offline” and “no account”. First screenshot should show the guided seated break. Test whether returning after a meeting is easier than editing an alarm.

Start with the founder over five working days. Record actual breaks, missed alerts and interruptions privately. Keep iterating only if at least three days include a voluntary break, quiet periods work and the founder wants to leave reminders on. Seek independent testers before extrapolating.

## Theme and icons

Light: deep spruce ink on warm paper. Dark: pale mint ink on a near-black spruce ground, with the same coral accent lifted for contrast (body text at least 8:1, progress and chart marks at least 3:1). The desk illustration keeps its daylight palette in both themes as a framed picture. Every action carries a `@foundry/icons` symbol beside its short label; the hour steppers are icon-only with spoken labels.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16. Dataset: 500 completed breaks and reminders on. Flow: open the app, start a one-minute break, pause, resume, finish, open Reminders and save.

```json
{
  "ios": {
    "coldStartP90Ms": 1200,
    "feedbackP95Ms": 100,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 180,
    "downloadMiB": 25
  },
  "android": {
    "coldStartP90Ms": 2000,
    "feedbackP95Ms": 150,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 220,
    "downloadMiB": 35
  }
}
```
