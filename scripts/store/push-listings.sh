#!/bin/zsh
# Push the App Store listing (text, categories, screenshots, review details) for one or more apps with EAS Metadata.
# Usage: scripts/store/push-listings.sh <app-id> [app-id ...]
# Needs: ASC_REVIEW_FIRST_NAME, ASC_REVIEW_LAST_NAME, ASC_REVIEW_PHONE (+country code, digits) in the environment.
# The listing itself comes from apps/<app-id>/store.config.js. See docs/PUBLISH-IOS.md.
set -u
root=${0:A:h:h:h}
if (( $# == 0 )); then echo "usage: $0 <app-id> [app-id ...]" >&2; exit 2; fi
for v in ASC_REVIEW_FIRST_NAME ASC_REVIEW_LAST_NAME ASC_REVIEW_PHONE; do
  if [[ -z "${(P)v:-}" ]]; then echo "$v is not set" >&2; exit 2; fi
done
if [[ ! "$ASC_REVIEW_PHONE" =~ '^\+[0-9]{8,15}$' ]]; then
  echo "ASC_REVIEW_PHONE must be + then the country code and number, digits only (e.g. +84901234567)" >&2; exit 2
fi
failed=()
for app in "$@"; do
  echo "== $app"
  if ! (cd "$root/apps/$app" && npx --no-install eas metadata:push --profile production); then failed+=("$app"); fi
done
if (( ${#failed} )); then echo "FAILED: ${failed[*]}" >&2; exit 1; fi
echo "Listings pushed: $*"
