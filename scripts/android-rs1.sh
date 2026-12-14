#!/bin/sh
# Speech set-up for the generated Android project (slice RS1, docs/specs/rani-speaks.product.md, RS-D15). Rani reads her lines
# aloud with the phone's own text to speech, through the plugin @capacitor-community/text-to-speech 8.0.2 (MIT). Since Android 11
# an app sees the phone's speech engine only if its manifest has a <queries> entry for android.intent.action.TTS_SERVICE. The
# plugin's own manifest has it and Gradle merges it in; if a plugin version ever drops it, this script writes it into the
# app's manifest. No permission is needed, and none may come in with the plugin. The android/ folder is created fresh on every
# CI build (npx cap add android), so this runs there, and the step fails if anything is not as expected.
# Usage: sh scripts/android-rs1.sh android                  (from the repo root, after `npm install` and `npx cap add android`)
#        sh scripts/android-rs1.sh --check-merged android   (after Gradle has built the app: checks the merged manifest)
set -e
fail() { echo "::error::$1"; echo "ANDROID RS1 SET-UP FAILED: $1" >&2; exit 1; }
TTS='android.intent.action.TTS_SERVICE'
WANT='8.0.2'
# true when the file has the TTS_SERVICE action inside a <queries> block
has_query() { perl -0ne 'exit(( /<queries>(?:(?!<\/queries>).)*<action android:name="android\.intent\.action\.TTS_SERVICE"\s*\/>(?:(?!<\/queries>).)*<\/queries>/s ) ? 0 : 1)' "$1"; }

if [ "$1" = "--check-merged" ]; then
  A="${2:-android}"
  [ -d "$A/app/build/intermediates" ] || fail "$A/app/build/intermediates not found (run this after the Gradle build)."
  L=$(find "$A/app/build/intermediates" -name AndroidManifest.xml -path '*merged*' ! -path '*androidTest*' ! -path '*UnitTest*' | sort)
  [ -n "$L" ] || fail "No merged AndroidManifest.xml under $A/app/build/intermediates."
  for F in $L; do
    echo "Merged manifest: $F"
    has_query "$F" || fail "$F has no <queries> entry for $TTS: the app could not see the phone's speech engine."
    # RS-D15: speaking needs no permission. None to do with sound or the microphone may be in the app.
    for P in RECORD_AUDIO MODIFY_AUDIO_SETTINGS CAPTURE_AUDIO_OUTPUT BLUETOOTH_CONNECT; do
      if grep -q "android.permission.$P\"" "$F"; then fail "$F asks for $P. Reading aloud needs no permission."; fi
    done
  done
  echo "Merged manifest check passed: the $TTS query is there, no audio permission."
  exit 0
fi

A="${1:-android}"
M="$A/app/src/main/AndroidManifest.xml"
D="${RS1_PLUGIN:-node_modules/@capacitor-community/text-to-speech}"
[ -f "$M" ] || fail "$M not found."
[ -f "$D/package.json" ] || fail "@capacitor-community/text-to-speech is not installed ($D/package.json not found)."
grep -Eq "\"version\": *\"$WANT\"" "$D/package.json" || fail "@capacitor-community/text-to-speech must be exactly $WANT."
PM="$D/android/src/main/AndroidManifest.xml"
[ -f "$PM" ] || fail "$PM not found."
if grep -q 'uses-permission' "$PM"; then fail "The text-to-speech plugin's manifest asks for a permission. Reading aloud needs none (RS-D15)."; fi
# RS-D15: the plugin may use only the phone's own speech (android.speech.tts) and Capacitor: no Google, Firebase or other
# library. Every import and every Gradle dependency is checked against a short list.
if [ -d "$D/android/src/main" ]; then
  BAD=$(find "$D/android/src/main" -name '*.java' -o -name '*.kt' | sort | xargs grep -hE '^[[:space:]]*import[[:space:]]' 2>/dev/null | grep -vE '^[[:space:]]*import[[:space:]]+(static[[:space:]]+)?(android|androidx|java|javax|kotlin|com\.getcapacitor)\.' || true)
  [ -z "$BAD" ] || fail "The text-to-speech plugin uses a library that is not the phone's own speech: $(echo "$BAD" | head -3 | tr '\n' ' ')"
fi
if [ -f "$D/android/build.gradle" ]; then
  BAD=$(grep -E '^[[:space:]]*(implementation|api|compileOnly|runtimeOnly)[[:space:](]' "$D/android/build.gradle" | grep -vE "fileTree\(|project\(':capacitor-android'\)|[\"']androidx\.appcompat:appcompat:" || true)
  [ -z "$BAD" ] || fail "The text-to-speech plugin's build.gradle pulls in another library: $(echo "$BAD" | head -3 | tr '\n' ' ')"
fi

if has_query "$PM"; then
  echo "RS1 set-up: the plugin's own manifest has the $TTS query (Gradle merges it in). The app's manifest is unchanged."
  exit 0
fi
if ! has_query "$M"; then
  if grep -q '<queries>' "$M"; then
    perl -0pi -e 's#</queries>#    <intent>\n            <action android:name="android.intent.action.TTS_SERVICE" />\n        </intent>\n    </queries>#' "$M"
  else
    perl -0pi -e 's#</manifest>#    <queries>\n        <intent>\n            <action android:name="android.intent.action.TTS_SERVICE" />\n        </intent>\n    </queries>\n</manifest>#' "$M"
  fi
fi
has_query "$M" || fail "The $TTS query is not in the app's manifest."
[ "$(grep -c "$TTS" "$M")" = 1 ] || fail "The manifest names $TTS more than once."
echo "RS1 set-up applied: the $TTS query is in the app's manifest."
