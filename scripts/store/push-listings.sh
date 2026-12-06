#!/bin/zsh
# Push the App Store listing (text, categories, screenshots, review details) for one or more apps with EAS Metadata.
# Usage: scripts/store/push-listings.sh <app-id> [app-id ...]
# Needs: ASC_REVIEW_FIRST_NAME, ASC_REVIEW_LAST_NAME, ASC_REVIEW_PHONE (+country code, digits) in the environment.
# The listing itself comes from apps/<app-id>/store.config.js. See docs/PUBLISH-IOS.md.
set -u
root=${0:A:h:h:h}
if (( $# == 0 )); then echo "usage: $0 <app-id> [app-id ...]" >&2; exit 2; fi
# Ask for any review contact value that is missing (or a phone in the wrong format) when run in a terminal.
prompts=(ASC_REVIEW_FIRST_NAME "Review contact first name: " ASC_REVIEW_LAST_NAME "Review contact last name: "
  ASC_REVIEW_PHONE "Review contact phone (+ country code, digits only, e.g. +84901234567): ")
for v q in "${prompts[@]}"; do
  while [[ -z "${(P)v:-}" || ( $v == ASC_REVIEW_PHONE && ! "${(P)v}" =~ '^\+[0-9]{8,15}$' ) ]]; do
    if [[ ! -t 0 ]]; then echo "$v is missing or invalid (phone: + then digits only)" >&2; exit 2; fi
    [[ -n "${(P)v:-}" ]] && echo "Phone must be + then digits only, no spaces or dashes." >&2
    read -r "?$q" val; typeset -gx $v="${val//[[:space:]-]/}"
    [[ $v != ASC_REVIEW_PHONE ]] && typeset -gx $v="$val"
  done
done
# eas-cli is not a repo dependency, so `npx --no-install eas` cannot resolve it: use the eas on PATH.
if ! command -v eas >/dev/null; then echo "eas not found on PATH (npm install -g eas-cli)" >&2; exit 2; fi
failed=()
for app in "$@"; do
  echo "== $app"
  if ! (cd "$root/apps/$app" && eas metadata:push --profile production); then failed+=("$app"); fi
done
if (( ${#failed} )); then echo "FAILED: ${failed[*]}" >&2; exit 1; fi
echo "Listings pushed: $*"
