# LabTrend store listing draft

**Status: draft. Name, keywords and identifier availability are not verified. Not submitted. Free app.**

## Identity

- Publisher: Tini Apps
- Home-screen name: LabTrend
- App Store name: **LabTrend: Lab Result Tracker** (28 characters)
- Subtitle: Chart the results you type (26 characters)
- Bundle / package ID: `app.runlumi.tiniapps.labtrend` (availability not checked)
- Category: Health & Fitness (candidate; alternative Productivity)
- Price: Free. No in-app purchases, no advertising.
- Age rating: 4+ / Everyone (no user-generated sharing, no web content)
- Privacy policy: <https://runlumi.app/apps/labtrend/privacy/>
- Support: <https://runlumi.app/apps/labtrend/support/>
- Keyword hypotheses (unverified volume): lab results, blood test, hba1c, cholesterol, trend, chart, medication, carer
- Google Play short description: Chart the lab results you type, with your medication changes marked on the same dates.

## Description draft

LabTrend draws the lab results you type as a chart over time, so you can see whether a number is moving before your next appointment.

- Add a test with its name and unit, then type each result with its date. Values are kept exactly as typed
- One large chart per test on graph paper, with a table behind it and a spoken summary for screen readers
- If you copy the range printed on your report, it is shown as a shaded band and results are described as within, above or below the range you entered
- Enter medications with dose, schedule and dates. Starts, dose changes and stops appear as dashed markers on the same time axis
- If the unit changes between results, the line breaks and the change is labelled. Nothing is converted
- Follow more than one person if you help care for someone. Use first names or initials only
- Share a one-page PDF summary for up to six tests, plus your medication list
- Export CSV, back up and restore. No account. Your records stay on your device.

LabTrend is a record keeper for numbers you type. It does not read reports, set ranges, interpret results, diagnose or
give medical advice, and it is not a medical record. Talk to your clinician about your results.

## Translated listings

`store-locales.cjs` (wired into `store.config.js`): de-DE, fr-FR, es-ES, es-MX, pt-BR, it, nl-NL, ja, ko, zh-Hans,
zh-Hant. Written natively on 2026-12-17, native-speaker review pending. Each says the app is in English and repeats the
scope note (no report reading, ranges, interpretation, diagnosis or advice; not a medical record).

## Claims to avoid

No medical, clinical, diagnostic, treatment, billing, legal or care-advice claims. No "HIPAA", "certified", "compliant"
or "doctor approved". No claim that it reads or imports reports, syncs with a portal, shares with a provider, or uses AI.
No "normal" or "abnormal" wording. No competitor names, price or savings claims. Competitor screenshots: TODO (human).

## Review notes

Free offline app; no account or demo login needed. To try it: add a test (name and unit), tap Add result and type a
few values on different dates, tap a point on the chart, add a medication from the medication icon, and share the
one-page summary from the document icon. Works offline, no notifications, no purchases. All values are typed by
the user. Health data stays on the device and leaves only through the share sheet when the user asks.

## Privacy label draft (to verify with a human)

App Store: Data Not Linked to You: Usage Data (Product Interaction), Identifiers (Device ID). Data Used to Track You: none.
Google Play Data safety: App activity (App interactions) and Device or other IDs. Collected, not shared, encrypted in
transit, purpose Analytics. Can be turned off in Settings.
The app sends anonymous usage statistics (app opens, session length, feature counts) to our own server. Not linked to
you, not used for tracking. Turn it off in Settings. First names or initials, tests, results, medications and notes are
stored only on the device. The share sheet (PDF, CSV, backup) is user-initiated.

## Screenshots

TODO: captures of the real build on iPhone and iPad, light and dark: home chart with the latest value, the table view,
a medication marker, the summary PDF.
