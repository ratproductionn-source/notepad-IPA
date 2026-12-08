#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${IOS_CERTIFICATE_BASE64:?Missing distribution certificate}" "${IOS_PROFILE_BASE64:?Missing ad hoc provisioning profile}"
: "${IOS_CERTIFICATE_PASSWORD:?Missing certificate password}"
work="$(mktemp -d "${RUNNER_TEMP:?}/mochi-sign.XXXXXX")"
keychain="$work/build.keychain-db"
installed_profile=""
cleanup() {
  security delete-keychain "$keychain" 2>/dev/null || true
  if [[ -n "$installed_profile" ]]; then rm -f "$installed_profile"; fi
  rm -rf "$work"
}
trap cleanup EXIT
printf '%s' "$IOS_CERTIFICATE_BASE64" | base64 -D > "$work/cert.p12"
printf '%s' "$IOS_PROFILE_BASE64" | base64 -D > "$work/profile.mobileprovision"
security cms -D -i "$work/profile.mobileprovision" > "$work/profile.plist"
password="$(openssl rand -hex 32)"
security create-keychain -p "$password" "$keychain"
security set-keychain-settings -lut 3600 "$keychain"
security unlock-keychain -p "$password" "$keychain"
security import "$work/cert.p12" -k "$keychain" -P "$IOS_CERTIFICATE_PASSWORD" -T /usr/bin/codesign -T /usr/bin/security >/dev/null
security set-key-partition-list -S apple-tool:,apple: -k "$password" "$keychain" >/dev/null
security list-keychains -d user -s "$keychain" "$HOME/Library/Keychains/login.keychain-db"
unset IOS_CERTIFICATE_BASE64 IOS_CERTIFICATE_PASSWORD IOS_PROFILE_BASE64

# The bundle ID in the generated Xcode project comes from capacitor.config.json.
bundle="$(node -p "require('./capacitor.config.json').appId")"
team="$(/usr/libexec/PlistBuddy -c 'Print TeamIdentifier:0' "$work/profile.plist")"
uuid="$(/usr/libexec/PlistBuddy -c 'Print UUID' "$work/profile.plist")"
python3 - "$work" "$bundle" "$team" "$uuid" <<'PY'
import datetime, pathlib, plistlib, sys
directory, bundle, team, uuid = sys.argv[1:]
root = pathlib.Path(directory)
profile = plistlib.loads((root / "profile.plist").read_bytes())
entitlements = profile["Entitlements"]
if not profile.get("ProvisionedDevices") or entitlements.get("get-task-allow"):
    sys.exit("Use an Ad Hoc distribution profile containing the target iPhone.")
if entitlements["application-identifier"].split(".", 1)[1] != bundle:
    sys.exit("Provisioning profile does not match capacitor.config.json appId.")
if profile["ExpirationDate"] <= datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None):
    sys.exit("Provisioning profile has expired.")
options = {"method": "release-testing", "destination": "export", "teamID": team,
           "signingStyle": "manual", "signingCertificate": "Apple Distribution",
           "provisioningProfiles": {bundle: uuid}}
(root / "ExportOptions.plist").write_bytes(plistlib.dumps(options))
PY
profile_dir="$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"
mkdir -p "$profile_dir"
installed_profile="$profile_dir/$uuid.mobileprovision"
cp "$work/profile.mobileprovision" "$installed_profile"
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$work/App.xcarchive" \
  DEVELOPMENT_TEAM="$team" CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY="Apple Distribution" \
  PROVISIONING_PROFILE_SPECIFIER="$uuid" CURRENT_PROJECT_VERSION="${GITHUB_RUN_NUMBER:-1}" archive
xcodebuild -exportArchive -archivePath "$work/App.xcarchive" -exportPath "$work/export" \
  -exportOptionsPlist "$work/ExportOptions.plist"
mkdir -p output
cp "$work/export/"*.ipa output/MochiNotes.ipa
