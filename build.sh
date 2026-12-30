#!/bin/bash
# Bible Commentary APK build (plain Java + WebView shell, no Gradle).
# Uses the local toolchain under ~/workspace/.android-build, same pattern
# as android-assignment-checker/build.sh.
set -e
BASE=$HOME/workspace/.android-build
PROJ=$HOME/workspace/android-bible-commentary
export JAVA_HOME=$BASE/jdk17
export ANDROID_HOME=$BASE/android-sdk
export PATH=$JAVA_HOME/bin:$PATH
BT=$ANDROID_HOME/build-tools/34.0.0
AJAR=$ANDROID_HOME/platforms/android-34/android.jar

cd $PROJ
rm -rf build && mkdir -p build/gen build/classes build/dex

echo "== aapt2 compile =="
$BT/aapt2 compile --dir res -o build/compiled.zip

echo "== aapt2 link (manifest + resources + assets) =="
# -0 z / -0 woff2: bundled chapter data is already gzipped and fonts are
# already compressed; storing them avoids double compression.
$BT/aapt2 link -o build/app-unsigned.apk \
  -I $AJAR \
  --manifest AndroidManifest.xml \
  --java build/gen \
  -A assets \
  -0 z -0 woff2 \
  --min-sdk-version 26 --target-sdk-version 34 \
  build/compiled.zip

echo "== javac =="
find src build/gen -name "*.java" > build/sources.txt
$JAVA_HOME/bin/javac -source 8 -target 8 -nowarn -encoding UTF-8 \
  -cp $AJAR -d build/classes @build/sources.txt

echo "== d8 =="
$BT/d8 --lib $AJAR --min-api 26 \
  --output build/dex \
  $(find build/classes -name "*.class" | tr '\n' ' ')

echo "== add classes.dex =="
python3 - "$PWD/build/app-unsigned.apk" "$PWD/build/dex/classes.dex" <<'EOF'
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(dex, 'classes.dex')
print("dex added")
EOF

echo "== zipalign =="
$BT/zipalign -f 4 build/app-unsigned.apk build/app-aligned.apk

echo "== signing =="
# Default: debug key (testing only). RELEASE=1: dedicated release key.
# Both keystores live OUTSIDE this project (~/.bible-commentary-keys)
# and must never be committed. Once the tutor installs a release-signed
# build, every update must use that same key and package id, installed
# OVER the existing app, or her cached chapters/settings will be lost.
KEYDIR=$HOME/.bible-commentary-keys
mkdir -p "$KEYDIR"
if [ "$RELEASE" = "1" ]; then
  KEYSTORE=$KEYDIR/release.keystore
  ALIAS=bible-commentary
  if [ ! -f "$KEYSTORE" ] || [ ! -f "$KEYDIR/release.keystore.pass" ]; then
    echo "Release keystore missing: $KEYSTORE (create it outside the repo first)" >&2
    exit 1
  fi
  KSPASS=$(cat "$KEYDIR/release.keystore.pass")
else
  KEYSTORE=$KEYDIR/debug.keystore
  ALIAS=androiddebugkey
  KSPASS=android
  if [ ! -f "$KEYSTORE" ]; then
    $JAVA_HOME/bin/keytool -genkeypair -keystore "$KEYSTORE" \
      -alias androiddebugkey -storepass android -keypass android \
      -keyalg RSA -keysize 2048 -validity 10950 \
      -dname "CN=Android Debug,O=Android,C=US"
    chmod 600 "$KEYSTORE"
  fi
fi
$BT/apksigner sign --ks "$KEYSTORE" \
  --ks-pass pass:"$KSPASS" --key-pass pass:"$KSPASS" \
  --ks-key-alias "$ALIAS" \
  --out build/bible-commentary.apk build/app-aligned.apk
echo "== verify =="
$BT/apksigner verify --print-certs build/bible-commentary.apk | head -3
ls -la build/bible-commentary.apk
echo BUILD_OK
