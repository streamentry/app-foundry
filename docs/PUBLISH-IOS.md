# Publish an iOS app from the command line

How a Foundry app goes from source to App Review using EAS and the App Store Connect (ASC) API. This document covers the
mechanics only. It does not replace [the release checklist](RELEASE.md): every gate there still applies, and
**publishing needs explicit human authorization naming the exact build numbers** (`AGENTS.md`, authority boundary).

Replace `<app>` with the app id (the folder under `apps/`). All commands run from the repository root unless noted.

## 0. One-time setup per app

1. Link the EAS project: `cd apps/<app> && npx --no-install eas init` (writes `extra.eas.projectId` into `app.json`).
2. Create the App Store Connect record by running the first TestFlight upload (step 2). Then record the app's ASC id
   in `apps/<app>/eas.json` under `submit.production.ios.ascAppId`. Without it, `eas submit --non-interactive` fails
   with "Set ascAppId in the submit profile".
3. Signing credentials (distribution certificate, provisioning profile) are managed by EAS. The first build or submit
   for a new app may ask for an Apple login in the terminal. A human types the Apple ID, password and 2FA code. Agents
   never do.

## 1. Bump and build

Set `expo.version` and a new `expo.ios.buildNumber` in `apps/<app>/app.json`. A build number is used once; any code
change after an upload needs a new number.

**Cloud build** (uses the EAS plan's iOS build quota):

```bash
cd apps/<app> && npx --no-install eas build --platform ios --profile production
```

**Local build** (when the cloud quota is used up). Output stays on the external drive (`AGENTS.md`, build output
location):

```bash
B=${FOUNDRY_BUILD_DIR:-/Volumes/SANDISK-Data/app-foundry-builds}/<app>/prod
cd apps/<app> && EAS_BUILD_DISABLE_EXPO_DOCTOR_STEP=1 EAS_LOCAL_BUILD_WORKINGDIR=$B/../work \
  EAS_LOCAL_BUILD_ARTIFACTS_DIR=$B npx --no-install eas build --platform ios --profile production --local \
  --non-interactive --output $B/<Name>.ipa
```

The local build plugin and an `npx` that adds `--no-install` must already be installed under the build directory.
Do not bypass the repository's package age rule to fetch them.

Check the result before uploading:

```bash
unzip -p $B/<Name>.ipa 'Payload/*.app/Info.plist' > /tmp/Info.plist
plutil -extract CFBundleShortVersionString raw /tmp/Info.plist; plutil -extract CFBundleVersion raw /tmp/Info.plist
```

## 2. Upload to App Store Connect (TestFlight)

```bash
cd apps/<app> && npx --no-install eas submit --platform ios --profile production --path <path-to>.ipa --non-interactive
```

EAS uses the ASC API key stored in its credentials service. Apple then processes the build (usually 5–15 minutes).
This uploads to TestFlight only. It does not submit for review.

## 3. Push the store listing

The listing (title, subtitle, description, keywords, categories, URLs, review notes, screenshots) is generated from
`apps/<app>/store.config.js` by `scripts/apple-store-metadata.cjs`. Screenshots are read from
`apps/<app>/store/screenshots/<displayType>/*.png` (for example `APP_IPHONE_67` at 1320×2868 and
`APP_IPAD_PRO_3GEN_129` at 2064×2752).

**Screenshots in every language** (used by ColdHold; any app with demo data can use it):

```bash
node scripts/store/capture-screenshots.mjs <app> --app <App.app> --device iphone   # then again with --device ipad
swiftc -O scripts/store/frame-screenshots.swift -o "$TMPDIR/frame" && "$TMPDIR/frame" apps/<app>/store
```

The `.app` is a Release simulator build made with `EXPO_PUBLIC_DEMO_SEED=1`. `apps/<app>/store/shots.json` names the
screens and holds the caption of each language. Captures go to `store/raw/`, framed pictures to `store/screenshots/`
(English, committed) and `store/localized/<language>/` (ignored by Git, made again when needed).
`asc-push-listing.mjs` uploads the localized set of every App Store language that has one; a language without one shows
the English pictures. `eas metadata:push` knows only the English set.

The App Review contact is personal data, so it comes from the environment and never from the repository:

```bash
export ASC_REVIEW_FIRST_NAME="First" ASC_REVIEW_LAST_NAME="Last" ASC_REVIEW_PHONE="+84901234567"
scripts/store/push-listings.sh <app> [<app> ...]
```

The phone must be `+`, the country code and the number, digits only. ASC rejects anything else with "Failed creating
store review details". The script checks the format before it calls EAS.

**Without an EAS project:** `eas metadata:push` needs the app linked to an EAS project, and the Expo account has a
project limit (25 on the current plan). When `eas init` fails with "reached its limit", push the same listing straight to
the ASC API instead. It needs the ASC key from step 4.1 as well as the review contact above:

```bash
node scripts/store/asc-push-listing.mjs <app>          # dry run: reads only, prints what it would set
node scripts/store/asc-push-listing.mjs --push <app>   # sets en-US text, categories, review details, screenshots
```

It reads the same `store.config.js` and screenshot folders, works on the open `PREPARE_FOR_SUBMISSION` version and
replaces each screenshot set it uploads. Then continue with step 4.

**Age rating:** `eas metadata:push` prints "Skipped age rating update, no advisory configured" because eas-cli
27.11 cannot send the newer required answers. `asc-submit-review.mjs --submit` sets it instead (step 4.3): every content
item `NONE` and every capability `false`, which rates the app 4+. That fits an offline record keeper. An app with web
access, chat, user content, ads or health topics needs its own answers set in App Store Connect before submitting.

## 4. Submit for App Review (ASC API)

Only after the human authorization named above: a person names the apps and exact builds ("submit CabQuote,
LiftSheet and BidWalk 1.0.0 (2)"). Approval of an earlier build does not carry over.

### 4.1 Credentials

The script needs an ASC API key with the App Manager role, from the environment only. Create one in App Store Connect
under Users and Access → Integrations → App Store Connect API and download the `.p8` file (Apple allows one download).
The Key ID is the part of the file name after `AuthKey_`; the Issuer ID is shown at the top of the keys page. One team
key covers every app in that team.

Keep the key outside git. The repository ignores `key-backups/`, so a local copy can live there with a `README.md`
that records the Key ID and Issuer ID (folder mode `700`, files `600`). Load it from the repository root:

```bash
export ASC_KEY_ID=<KEYID> ASC_KEY_PATH=$PWD/key-backups/AuthKey_<KEYID>.p8
export ASC_ISSUER_ID=$(sed -nE 's/.*Issuer ID:[[:space:]]*([0-9a-f-]{36}).*/\1/p' key-backups/README.md | head -1)
```

Never commit the `.p8` file or paste key values into issues, logs or chat. Do not export placeholder text: the script
then fails reading the key file. Node must reach `api.appstoreconnect.apple.com`; inside an agent sandbox that blocks
it, every app reports `FAIL fetch failed`.

### 4.2 One-time App Privacy answers (manual)

The listing's privacy policy URL is `https://runlumi.app/apps/<app>/privacy/`, from
`site/src/pages/<app>/privacy.astro`. It must load before App Privacy can be published, so deploy the site first
(`site/README.md`, "Deploy") and check it:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://runlumi.app/apps/<app>/privacy/   # expect 200
```

Apple has no public API for App Privacy. Before the first submission of each app, open App Store Connect → the app →
App Privacy, answer the data-collection questions truthfully and press **Publish**. Every Foundry app sends anonymous
usage statistics through `@foundry/telemetry` ([TELEMETRY.md](TELEMETRY.md)), so the answer is **not** "Data Not
Collected". Use the label from `docs/TELEMETRY.md`:

- Data Used to Track You: **none**.
- Data Linked to You: **none**.
- Data Not Linked to You: **Usage Data → Product Interaction** and **Identifiers → Device ID**, purpose Analytics (the
  Device ID is a random install ID, not a hardware or advertising ID).

The label must match `NSPrivacyCollectedDataTypes` in the app's `app.json` and the privacy page. An app already
published as "Data Not Collected" (see `release-queue.md`) must republish App Privacy with this label before its
next submission. Without a published label, submission fails with `STATE_ERROR.APP_DATA_USAGES_REQUIRED`.

For Google Play, answer Data safety the same way: data collected is **App activity → App interactions** and **Device or
other IDs**, purpose Analytics, not shared with third parties, encrypted in transit, and collection can be turned off in
Settings. Whether to mark it "optional" is the owner's Play Console choice.

### 4.3 Dry run, then submit

```bash
node scripts/store/asc-submit-review.mjs <app> [<app> ...]            # dry run: reads only, changes nothing
node scripts/store/asc-submit-review.mjs --submit <app> [<app> ...]   # sets what is missing, then submits
```

For each app the script reads the ASC id from `apps/<app>/eas.json`, and the version and build number from
`apps/<app>/app.json`. It refuses (`SKIP`) when there is no open version with that version string, or no build with
exactly that number in processing state `VALID`. One exception: when the only open version is a draft
(`PREPARE_FOR_SUBMISSION`) with another string, such as the `1.0` that App Store Connect creates with the record,
`--submit` renames it to `expo.version` first. Otherwise the dry run prints what `--submit` would do, for example:

```
cabquote: DRY RUN would set content rights, free price, availability, 26 age-rating answers (NONE/false), then attach 1.0.0 (2) and submit for review
```

With `--submit`, in this order and each only when it is still unset:

| Step           | Value set                                                | Why the script sets it                             |
| -------------- | -------------------------------------------------------- | -------------------------------------------------- |
| Version string | `expo.version` (for example `1.0` becomes `1.0.0`)       | ASC creates the first version as `1.0`.            |
| Content rights | `DOES_NOT_USE_THIRD_PARTY_CONTENT`                       | Required; Foundry apps ship only original content. |
| Price          | Free (USA base, price point 0)                           | New apps launch free (`AGENTS.md`, monetization).  |
| Availability   | Every territory except China (`CHN`), new territories on | China needs an ICP filing first.                   |
| Age rating     | Every content item `NONE`, every capability `false` (4+) | `eas metadata:push` cannot send the newer answers. |

Then it attaches the build to the version, reuses an open (`READY_FOR_REVIEW`) review submission or creates one, adds
the version to it and submits. Success prints `submitted 1.0.0 (2), state WAITING_FOR_REVIEW`.

An app that differs from these defaults (paid, web access, chat, user content, ads, health topics, third-party
content, a narrower territory list) must have those settings made in App Store Connect first. The script never
overwrites a value that is already set, except age-rating answers that are not yet `NONE`/`false`: do not run it on
such an app.

### 4.4 Errors and retries

A failed run leaves whatever it already set (declarations, age rating, build attachment, an empty review
submission). Running it again is safe: it skips what is set and reuses the open submission. Apple's reasons are
printed in full:

| Message                                             | Fix                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------- |
| `ASC_KEY_ID is not set`                             | Export the three key variables in the same shell (4.1).             |
| `fetch failed`                                      | No network to Apple from this process (sandbox or offline).         |
| `401`                                               | Wrong Key ID or Issuer ID, revoked key, or a key from another team. |
| `APP_DATA_USAGES_REQUIRED`                          | Publish App Privacy answers (4.2).                                  |
| `contentRightsDeclaration` / `APP_PRICING_REQUIRED` | Should be set by the script; rerun and check its output.            |
| `SKIP … not VALID yet`                              | Apple is still processing the build; wait and rerun.                |
| `SKIP no open … version`                            | Several open versions or none: fix them in App Store Connect.       |

## 5. After submission

- Track status in App Store Connect. `automaticRelease: true` in the metadata releases the version when it is approved.
- Record the build numbers, the source commit, the authorization and the submission state in the release evidence
  ([the release checklist](RELEASE.md), "Record evidence and run preflight").
- Any change after submission is a new build number and a new authorization.
