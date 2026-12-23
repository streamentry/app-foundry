#!/bin/bash
# Signed store builds without an EAS project. Usage: local-build.sh ios|android <app-id>
# iOS: expo prebuild, xcodebuild archive and export with automatic signing through the App Store Connect API key.
# Android: expo prebuild, then a Gradle release bundle signed with an upload keystore from key-backups/.
# Output goes to $FOUNDRY_BUILD_DIR/<app-id>/prod (default /Volumes/SANDISK-Data/app-foundry-builds). Secrets are read from
# key-backups/ (git-ignored) and are never printed.
set -euo pipefail
MODE=${1:?ios|android}; ID=${2:?app id}
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
KEYS=${FOUNDRY_KEYS_DIR:-/Volumes/SANDISK-Data/runlumi/app-foundry/key-backups}
B=${FOUNDRY_BUILD_DIR:-/Volumes/SANDISK-Data/app-foundry-builds}; OUT=$B/$ID/prod
TEAM=7MBXZKYSY4
mkdir -p "$OUT"
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 CI=1 EXPO_NO_TELEMETRY=1
unset EXPO_PUBLIC_DEMO_SEED
# Anonymous usage statistics (docs/TELEMETRY.md). TELEMETRY_ENDPOINT, TELEMETRY_KEY and TELEMETRY_KID come from the
# environment or from key-backups/telemetry.env, and become EXPO_PUBLIC_TELEMETRY_* for Metro. Values are never
# printed. Every store build must carry them; FOUNDRY_TELEMETRY=off builds without (that build sends nothing).
unset EXPO_PUBLIC_TELEMETRY_ENDPOINT EXPO_PUBLIC_TELEMETRY_KEY EXPO_PUBLIC_TELEMETRY_KID EXPO_PUBLIC_TELEMETRY_ENV
if [ -f "$KEYS/telemetry.env" ]; then set -a; . "$KEYS/telemetry.env"; set +a; fi
TELEMETRY_EXPORTS=$(node "$ROOT/scripts/telemetry-env.mjs" --shell) || { echo "TELEMETRY CONFIG INVALID"; exit 1; }
if [ -z "$TELEMETRY_EXPORTS" ] && [ "${FOUNDRY_TELEMETRY:-on}" != off ]; then
  echo "TELEMETRY CONFIG MISSING: set TELEMETRY_ENDPOINT and TELEMETRY_KEY (see docs/TELEMETRY.md), or FOUNDRY_TELEMETRY=off"; exit 1
fi
eval "$TELEMETRY_EXPORTS"; unset TELEMETRY_EXPORTS TELEMETRY_ENDPOINT TELEMETRY_KEY TELEMETRY_KID
cd "$ROOT/apps/$ID"

if [ "$MODE" = ios ]; then
  KID=${ASC_KEY_ID:-ZK6GN5NU72}; KEY=$KEYS/AuthKey_$KID.p8
  ISS=${ASC_ISSUER_ID:-$(sed -nE 's/.*Issuer ID:[[:space:]]*([0-9a-f-]{36}).*/\1/p' "$KEYS/README.md" | head -1)}
  AUTH=(-allowProvisioningUpdates -authenticationKeyPath "$KEY" -authenticationKeyID "$KID" -authenticationKeyIssuerID "$ISS")
  npx --no-install expo prebuild -p ios --clean > "$OUT/prebuild-ios.log" 2>&1
  WS=$(ls -d ios/*.xcworkspace | head -1); SCHEME=$(basename "$WS" .xcworkspace)
  rm -rf "$OUT/$ID.xcarchive" "$OUT/export"
  xcodebuild archive -workspace "$WS" -scheme "$SCHEME" -configuration Release -destination 'generic/platform=iOS' \
    -archivePath "$OUT/$ID.xcarchive" -derivedDataPath "$OUT/DerivedData" "${AUTH[@]}" DEVELOPMENT_TEAM=$TEAM CODE_SIGN_STYLE=Automatic > "$OUT/archive.log" 2>&1
  grep -q "ARCHIVE SUCCEEDED" "$OUT/archive.log" || { echo "ARCHIVE FAILED"; tail -25 "$OUT/archive.log"; exit 1; }
  for dest in export upload; do
    cat > "$OUT/$dest.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>method</key><string>app-store-connect</string><key>teamID</key><string>$TEAM</string><key>signingStyle</key><string>automatic</string><key>destination</key><string>$dest</string></dict></plist>
PL
  done
  xcodebuild -exportArchive -archivePath "$OUT/$ID.xcarchive" -exportPath "$OUT/export" -exportOptionsPlist "$OUT/export.plist" "${AUTH[@]}" > "$OUT/export.log" 2>&1
  IPA=$(ls "$OUT"/export/*.ipa | head -1); cp "$IPA" "$OUT/$ID-1.ipa"; ls -la "$OUT/$ID-1.ipa"
  if [ "${SKIP_UPLOAD:-0}" != 1 ]; then
    xcodebuild -exportArchive -archivePath "$OUT/$ID.xcarchive" -exportPath "$OUT/upload" -exportOptionsPlist "$OUT/upload.plist" "${AUTH[@]}" > "$OUT/upload.log" 2>&1 \
      && grep -qiE "upload succeeded|Uploaded" "$OUT/upload.log" && echo uploaded || { echo "UPLOAD FAILED"; tail -15 "$OUT/upload.log"; exit 1; }
  fi
else
  : "${JAVA_HOME:=/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home}"; : "${ANDROID_HOME:=/Volumes/SSD/Developer/Android/sdk}"; export JAVA_HOME ANDROID_HOME
  export PATH=$JAVA_HOME/bin:$PATH
  STORE=$KEYS/$ID-upload.keystore; PASSF=$KEYS/$ID-upload.pass
  if [ ! -f "$STORE" ]; then
    openssl rand -hex 16 > "$PASSF"; chmod 600 "$PASSF"
    keytool -genkeypair -keystore "$STORE" -storetype PKCS12 -alias upload -keyalg RSA -keysize 2048 -validity 10000 \
      -storepass "$(cat "$PASSF")" -keypass "$(cat "$PASSF")" -dname "CN=Tini Apps $ID, O=Cloudjet, C=SG" > /dev/null 2>&1
    chmod 600 "$STORE"; echo "created upload keystore for $ID in key-backups"
  fi
  npx --no-install expo prebuild -p android --clean > "$OUT/prebuild-android.log" 2>&1
  python3 - <<'PY'
import re,io
p='android/app/build.gradle'; s=open(p).read()
rel="""        release {
            storeFile file(System.getenv("UPLOAD_KEYSTORE"))
            storePassword System.getenv("UPLOAD_PASS")
            keyAlias "upload"
            keyPassword System.getenv("UPLOAD_PASS")
        }
"""
s=s.replace("signingConfigs {\n","signingConfigs {\n"+rel,1)
i=s.index("buildTypes {"); j=s.index("release {",i)
s=s[:j]+re.sub(r"signingConfig signingConfigs\.debug","signingConfig signingConfigs.release",s[j:],count=1)
open(p,'w').write(s)
PY
  export UPLOAD_KEYSTORE=$STORE UPLOAD_PASS=$(cat "$PASSF")
  (cd android && ./gradlew --no-daemon :app:bundleRelease > "$OUT/gradle.log" 2>&1) || { echo "GRADLE FAILED"; tail -25 "$OUT/gradle.log"; exit 1; }
  cp android/app/build/outputs/bundle/release/app-release.aab "$OUT/$ID-1.aab"; ls -la "$OUT/$ID-1.aab"
fi
