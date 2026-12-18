#!/usr/bin/env bash
# Upload a release's JS bundle and source map to GlitchTip (or any Sentry-compatible server), so JS errors
# show real function names, files and lines instead of <bundle>:1:<column>.
#
#   scripts/upload-glitchtip-sourcemaps.sh android <release> <dist>
#     e.g. scripts/upload-glitchtip-sourcemaps.sh android 'com.quickpoll.app@1.1.10+58' 58
#   scripts/upload-glitchtip-sourcemaps.sh ios <path to .xcarchive>
#
# The release must equal what the app reports: "<bundle id>@<version>+<build>" (the native release Sentry reads). On iOS it
# is read from the archive's Info.plist, and the source map is the one ios/.xcode.env asks Xcode to keep.
# Environment (sentry-cli's own variable names): SENTRY_URL, SENTRY_ORG, SENTRY_PROJECT, SENTRY_AUTH_TOKEN.
# Run it after the release was built; the fastlane lanes call it through upload_glitchtip_sourcemaps!.
set -euo pipefail

platform="${1:?usage: $0 android <release> <dist> | ios <xcarchive>}"
# Resolved here so a release does not depend on the operator's shell. A token in the environment only counts
# when SENTRY_URL is set too: an app's .env can still hold an old sentry.io token, which GlitchTip refuses.
token_file="$HOME/Dev/Krontelli/.secrets/glitchtip-api-token"
if [ -z "${SENTRY_URL:-}" ] && [ -r "$token_file" ]; then
  SENTRY_AUTH_TOKEN="$(tr -d '[:space:]' < "$token_file")"
fi
export SENTRY_URL="${SENTRY_URL:-https://errors.krontelli.com}" SENTRY_ORG="${SENTRY_ORG:-krown}" \
  SENTRY_PROJECT="${SENTRY_PROJECT:-obligio}" SENTRY_AUTH_TOKEN="${SENTRY_AUTH_TOKEN:-}"
[ -n "$SENTRY_AUTH_TOKEN" ] || { echo "SENTRY_AUTH_TOKEN is not set and $token_file cannot be read" >&2; exit 1; }

root="$(cd "$(dirname "$0")/.." && pwd)"
cli="$root/node_modules/.bin/sentry-cli"

case "$platform" in
  android)
    release="${2:?usage: $0 android <release> <dist>}"
    dist="${3:?usage: $0 android <release> <dist>}"
    name="index.android.bundle"
    bundle="$root/android/app/build/generated/assets/react/release/$name"
    map="$root/android/app/build/generated/sourcemaps/react/release/$name.map"
    ;;
  ios)
    archive="${2:?usage: $0 ios <xcarchive>}"
    app="$(find "$archive/Products/Applications" -maxdepth 1 -name '*.app' | head -n 1)"
    [ -n "$app" ] || { echo "no .app in $archive" >&2; exit 1; }
    plist() { /usr/libexec/PlistBuddy -c "Print :$1" "$app/Info.plist"; }
    dist="$(plist CFBundleVersion)"
    release="$(plist CFBundleIdentifier)@$(plist CFBundleShortVersionString)+$dist"
    name="main.jsbundle"
    bundle="$app/$name"
    map="$root/ios/build/glitchtip/$name.map"
    ;;
  *)
    echo "unknown platform: $platform" >&2
    exit 1
    ;;
esac

[ -f "$bundle" ] || { echo "missing JS bundle: $bundle (build the release first)" >&2; exit 1; }
[ -f "$map" ] || { echo "missing source map: $map (build the release first)" >&2; exit 1; }
[ -x "$cli" ] || { echo "missing sentry-cli at $cli (run npm install)" >&2; exit 1; }

stage="$(mktemp -d)"
trap 'rm -rf "${stage:?}"' EXIT
cp "$bundle" "$stage/$name"
cp "$map" "$stage/$name.map"

# Create-or-get (ticket 52), as Krontelli's upload-native-symbols.py does it: the project-scoped endpoint answers
# 201 whether or not the release exists (an event, the other platform or the symbol upload may have made it) and
# adds this project to it. Anything other than a 2xx is a real failure. The token reaches curl on stdin, never argv.
case "$release" in *[\"\\]*) echo "release $release contains a quote or backslash" >&2; exit 1 ;; esac
gt_status="$(printf 'Authorization: Bearer %s\n' "$SENTRY_AUTH_TOKEN" | curl -sS -H @- -H 'Content-Type: application/json' \
  -A 'krontelli-ops/1.0' -o "$stage/release.json" -w '%{http_code}' --data "{\"version\":\"$release\"}" \
  "$SENTRY_URL/api/0/projects/$SENTRY_ORG/$SENTRY_PROJECT/releases/")"
case "$gt_status" in
  2??) rm -f "$stage/release.json" ;;
  *) echo "GlitchTip answered $gt_status creating release $release: $(head -c 300 "$stage/release.json")" >&2; exit 1 ;;
esac
"$cli" sourcemaps upload --release "$release" --dist "$dist" --url-prefix 'app:///' "$stage"
echo "Uploaded source maps for $release (dist $dist) to $SENTRY_URL"
