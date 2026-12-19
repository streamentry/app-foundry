# DeskBreak · MOB-114 · first-use design

A quiet desk by a sunny window. A remote or open-office worker should start a 60-second seated break with one tap, get a usable first cue within three seconds on a supported phone, and silence a meeting in two taps. Targets remain unmeasured on devices. Stop expansion if reminders are unwelcome or any movement causes discomfort.

Use deep spruce on warm paper, coral knitwear, an ochre sun and a pale mint room. The desk scene is made of original geometric layers. The same figure performs each move, paired with a short live cue and plain-language directions. The illustration is a cue, never a measurement of joint angles. Use platform serif headings, system controls, scalable text, touch targets at least 48 logical units and a single-column reading order. No score, streak penalty, rating interruption or forced tutorial. Use calm progress, optional taps at transitions, still poses under reduced motion and a visible pause action. Aim for under 50 MB base download and 60 fps on midrange hardware. Measure before release.

## Why a separate trial

Stillbell is a meditation timer. A desk worker needs a different recurring action, a short movement sequence plus control over interruptions. Compare US iPhone listings checked 2026-12-18. [DeskStretch](https://apps.apple.com/us/app/id6787983924) already has offline animation and work hours. [deskmo](https://apps.apple.com/us/app/id6828071707) distinguishes home and office. [Stand Up!](https://apps.apple.com/us/app/id828244687) includes flexible intervals and pausing. [Stretch Reminder & Desk Breaks](https://apps.apple.com/us/app/id6761479031) offers short step-by-step cues. Free alternative is a repeating phone alarm. Grossing rank, low-star complaint frequency, search traffic, retention and age fit are unknown. The [market comparison](docs/market-comparison.md) (store listings checked 2026-12-18, no hands-on tests) supports a narrow claim only: DeskBreak is the one free option with every guided break unlocked and no ads, account, tracking or purchases, and the only one with a one-tap meeting pause and lunch mute. It is behind on exercise count, languages and Apple Watch. A timed task comparison on devices is still owed. Test “desk stretch reminder” with “offline” and “no account”. First screenshot should show the guided seated break. Test whether returning after a meeting is easier than editing an alarm.

Start with the founder over five working days. Record actual breaks, missed alerts and interruptions privately. Keep iterating only if at least three days include a voluntary break, quiet periods work and the founder wants to leave reminders on. Seek independent testers before extrapolating.

## Motion and demonstrations (build 4)

Evidence, gathered 2026-12-19 and recorded in the [market comparison](docs/market-comparison.md#review-mining-2026-12-19):

- **Demonstrations.** Rival apps teach moves with video, 3D or Lottie. Reviewers praise illustrations that need no video and beeping cues at transitions.
- **Top complaints.** Paywalls, too few moves that repeat, streak shame, and timers that reset on pause.
- **Microbreaks.** A meta-analysis finds that breaks of 10 minutes or less modestly raise vigor and lower fatigue. They show no reliable productivity gain, so we claim none ([Albulescu 2022](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0272460)).

**Signature element: the figure moves.**

- Every one of the 12 moves (two per area) is a code-drawn loop: no video, no download, no network.
- **Cycles.** Each loop runs 5–12 s, close to five or six calm breaths a minute.
- **Beats.** A loop is a list of named beats (move, hold, return), and each beat eases the pose with a sine in-out curve. Holds keep the figure still.
- **Mirror view.** "Turn left" moves toward the viewer's left, so people follow without translating sides.
- **Cue marks.** Small spruce marks show direction: dot trails, shoulder ticks, a sight line to a far tree in the window, and a circle guide for the eyes. They appear only for the move that needs them.

**One clock.**

- The figure, the live cue ("Hold", "Turn right") and the countdown ring all read the elapsed time of the current 30-second move.
- Pause freezes all three where they are. Resume continues from the same pose; nothing resets.
- Swap move keeps the time already spent on the step.

**Motion tokens.** Only transform and opacity animate, always on the native driver (UI thread).

| Use              | Duration                  | Easing                                                                  |
| ---------------- | ------------------------- | ----------------------------------------------------------------------- |
| Press feedback   | instant                   | Scale to 0.97, opacity to 0.85                                          |
| Screen enter     | 300 ms                    | Emphasized decelerate `bezier(0.05, 0.7, 0.1, 1)`; 12 pt rise with fade |
| Week bars grow   | 450 ms, 40 ms stagger     | Same curve, scale from the baseline                                     |
| Completion badge | 520 ms                    | Out-back 1.6, once                                                      |
| Countdown ring   | the move's remaining time | Linear: time is not an emotion                                          |
| Demonstrations   | 5–12 s loop               | Sampled sine in-out per beat                                            |
| Resting picture  | 10 s loop                 | Breath rise of 1.5 pt and 2%, leaf sway of 2°, steam, sun glow          |

Ambient motion (leaves, steam, sun glow, breathing) plays only on the resting picture (home and Break complete), never during a move.

**Haptics.** Optional and off by default (Gentle taps):

- A selection tick at each new move and at each beat marked as a turn or switch.
- A success notification at the end of a break.
- Nothing per second, and nothing on errors.

**Reduce Motion** (iOS Reduce Motion, Android Remove animations):

- The figure holds the end pose of the current beat and swaps without moving when the cue changes.
- The ring steps with the app timer.
- Screens fade in for 150 ms without rising.
- The badge fades, the bars and resting picture are static, and cue text and haptics are unchanged.
- The setting is read once and cached, so later screens open in the right mode.

**Review request.** This is the native StoreKit or Play In-App Review sheet, never a custom dialog. Rules:

- **When.** Only after three completed breaks on three different local days, 1.2 s after the user taps Done on Break complete and is back home.
- **Limits.** At most once per app version and once per 120 days. A later completed break is needed after both limits expire.
- **Reservation.** The attempt is saved before the request and never retried. Logic: `reviewDue` in `src/core.ts`, with tests.
- **Never shown** during a break, at launch, in Settings or on errors.

**Differences from rivals and siblings.**

- **Composition.** A framed daylight room, rather than a video card or a 3D avatar on a blank stage.
- **Interaction.** One shared clock drives the figure, the cue and the ring, and pause never resets the timer.
- **Shape and density.** A countdown ring with a serif numeral sits beside a single live cue; there is no exercise list during a break.
- **Typography.** A serif title and cue, rather than all-sans fitness branding.
- **Motion.** A slow, breath-paced loop with holds, not upbeat music or a coach voice.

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
