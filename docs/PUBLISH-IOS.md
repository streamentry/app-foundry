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

The App Review contact is personal data, so it comes from the environment and never from the repository:

```bash
export ASC_REVIEW_FIRST_NAME="First" ASC_REVIEW_LAST_NAME="Last" ASC_REVIEW_PHONE="+84901234567"
scripts/store/push-listings.sh <app> [<app> ...]
```

The phone must be `+`, the country code and the number, digits only. ASC rejects anything else with "Failed creating
store review details". The script checks the format before it calls EAS.

**Age rating:** `eas metadata:push` prints "Skipped age rating update, no advisory configured" because eas-cli
27.11 cannot send the newer required answers. `asc-submit-review.mjs --submit` sets it instead (step 4): every content
item `NONE` and every capability `false`, which rates the app 4+. That fits an offline record keeper. An app with web
access, chat, user content, ads or health topics needs its own answers set in App Store Connect before submitting.

## 4. Submit for App Review (ASC API)

Only after the human authorization named above. With `--submit` the script first sets the age rating (step 3), then
attaches the build whose number matches
`expo.ios.buildNumber` and whose processing state is `VALID` to the open version that matches `expo.version`, then
creates and submits a review submission.

Credentials: an ASC API key with the App Manager role, from the environment only. Create one in App Store Connect
under Users and Access → Integrations → App Store Connect API, and download the `.p8` file (Apple allows one download).
Keep it outside the repository, for example in `~/.appstoreconnect/private_keys/AuthKey_<KEYID>.p8`; the Key ID is the
part of the file name after `AuthKey_`, and the Issuer ID is shown at the top of the keys page. One team key covers
every app in that team.

```bash
export ASC_KEY_ID=... ASC_ISSUER_ID=... ASC_KEY_PATH=/path/outside/the/repo/AuthKey_XXXX.p8
node scripts/store/asc-submit-review.mjs <app> [<app> ...]            # dry run: checks, changes nothing
node scripts/store/asc-submit-review.mjs --submit <app> [<app> ...]   # submits for review
```

A dry run reports `SKIP` when the build is still processing or no open version exists. Run it again after Apple
finishes processing. Never commit the `.p8` file or paste key values into issues, logs or chat.

## 5. After submission

- Track status in App Store Connect. `automaticRelease: true` in the metadata releases the version when it is approved.
- Record the build numbers, the source commit, the authorization and the submission state in the release evidence
  ([the release checklist](RELEASE.md), "Record evidence and run preflight").
- Any change after submission is a new build number and a new authorization.
