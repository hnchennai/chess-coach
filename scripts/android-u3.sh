#!/bin/sh
# Vibration set-up for the generated Android project (slice U3, docs/specs/delight.product.md, U3-D2). The app buzzes on a
# capture with the web Vibration API (navigator.vibrate), which Android's WebView allows only when the app has the normal
# VIBRATE permission. It is not a dangerous permission: no prompt, nothing on the Data safety form. The android/ folder is
# created fresh on every CI build (npx cap add android), so it is written here, and the step fails if it did not apply.
# Usage: sh scripts/android-u3.sh android                  (after `npx cap add android`)
#        sh scripts/android-u3.sh --check-merged android   (after Gradle has built the app: checks the merged manifest)
set -e
fail() { echo "::error::$1"; echo "ANDROID U3 SET-UP FAILED: $1" >&2; exit 1; }
VIB='android.permission.VIBRATE'

if [ "$1" = "--check-merged" ]; then
  A="${2:-android}"
  [ -d "$A/app/build/intermediates" ] || fail "$A/app/build/intermediates not found (run this after the Gradle build)."
  L=$(find "$A/app/build/intermediates" -name AndroidManifest.xml -path '*merged*' ! -path '*androidTest*' ! -path '*UnitTest*' | sort)
  [ -n "$L" ] || fail "No merged AndroidManifest.xml under $A/app/build/intermediates."
  for F in $L; do
    echo "Merged manifest: $F"
    grep -q "android:name=\"$VIB\"" "$F" || fail "$F does not ask for VIBRATE."
  done
  echo "Merged manifest check passed: VIBRATE present."
  exit 0
fi

A="${1:-android}"
M="$A/app/src/main/AndroidManifest.xml"
[ -f "$M" ] || fail "$M not found."
LINE="<uses-permission android:name=\"$VIB\" />"
if ! grep -qF "$LINE" "$M"; then
  U3_LINE="$LINE" perl -0pi -e 's#</manifest>#    $ENV{U3_LINE}\n</manifest>#' "$M"
fi
[ "$(grep -cF "$LINE" "$M")" = 1 ] || fail "VIBRATE is not in the manifest exactly once."
[ "$(grep -c "$VIB" "$M")" = 1 ] || fail "The manifest names VIBRATE somewhere else too."
perl -0ne 'exit(( /<manifest\b.*VIBRATE" \/>\s*<\/manifest>\s*$/s ) ? 0 : 1)' "$M" || fail "The VIBRATE line is not inside <manifest>."
echo "U3 set-up applied: VIBRATE in the app's manifest."
