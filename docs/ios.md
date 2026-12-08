# Build and install on iPhone

The **Build Mochi Notes for iOS** workflow targets iOS 16.0 or newer, including iOS 16.7.16. Choose `unsigned-ipa` to build for an iPhone and sign later, `signed-ipa` for a provisioned Ad Hoc build, or `simulator` for a Mac running iOS Simulator. It does not publish to the App Store.

## Build without signing secrets

Open **Actions → Build Mochi Notes for iOS → Run workflow** on `main` and choose `unsigned-ipa`. Download **MochiNotes-unsigned-ipa** from the completed run and extract `MochiNotes-unsigned.ipa`. This contains a Release build for physical devices. It needs a valid Apple signature and provisioning profile before iOS can install it. To get an installable IPA directly from GitHub, use the signed build setup below.

If a previous run reported `Missing distribution certificate`, re-running that job repeats its original workflow and inputs. Start a **new workflow run** to choose a different target.

If GitHub reports `The job was not acquired by Runner`, Xcode did not start. The workflow now uses the standard `macos-26-intel` pool and still builds for arm64 iPhones. Start a **new workflow run** on `main` to use the updated runner; re-running an older attempt keeps its original workflow revision.

## One-time setup for signed Ad Hoc builds

1. Put the project in your GitHub repository, including `.github/workflows/ios.yml`, `scripts/build-ipa.sh`, `assets/ios-icon.png`, `capacitor.config.json`, and `pnpm-lock.yaml`. The workflow must be on the default branch for the **Run workflow** button to appear. `ios/` is generated from the locked Capacitor template during each build.
2. For a physical iPhone, use an Apple Developer Program team. Register an explicit App ID that you own and set `appId` in `capacitor.config.json` to that identifier. Keep it stable for subsequent updates.
3. Register the iPhone's UDID with the team. Create an **Ad Hoc** provisioning profile for that App ID, device, and **Apple Distribution** certificate. Export the certificate **with its private key** as a password-protected `.p12` from your signing machine.
4. In GitHub **Settings → Environments**, create `ios-signing`. Add these **environment secrets**:

   | Secret | Value |
   | --- | --- |
   | `IOS_CERTIFICATE_BASE64` | Base64 encoding of the `.p12` file |
   | `IOS_CERTIFICATE_PASSWORD` | The `.p12` export password |
   | `IOS_PROFILE_BASE64` | Base64 encoding of the `.mobileprovision` file |

   On a Mac, `base64 -i distribution.p12 | pbcopy` copies the certificate value. Use the same command with the profile filename for the profile value. Paste directly into the corresponding GitHub secret. Keep the files, passwords, and encoded values out of the repository. Restrict the signing environment to trusted branches.

## Build and install

1. Open **Actions → Build Mochi Notes for iOS → Run workflow**. Choose `signed-ipa` for your registered phone.
2. The Linux job builds the web app and runs browser regression tests. After those pass, the macOS job generates the Swift Package Manager project and runs Xcode archive/export. Signing material is imported into a temporary keychain.
3. Download the **MochiNotes-signed-ipa** artifact from the successful run and unzip it to get `MochiNotes.ipa`. Connect the registered iPhone to a Mac and use **Apple Configurator → Add → Apps → Choose from my Mac** to install the IPA. Enable Developer Mode on the phone if prompted.

For a simulator build, choose `simulator`, download **MochiNotes-simulator**, extract the inner ZIP on a Mac, then run `xcrun simctl install booted App.app` with the Simulator open.

If signing fails, check that the profile is unexpired, includes the intended device and distribution certificate, and exactly matches the app's bundle ID. This workflow does not automatically register devices or create certificates. A downloaded GitHub artifact link alone does not install an IPA through Safari.

## Local native project

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm exec cap add ios --packagemanager SPM
```

Run `cap add ios` only once per working copy; use `pnpm exec cap sync ios` after rebuilding the web app. On macOS, `pnpm exec cap open ios` opens the project in Xcode. For local device builds, set the same deployment target (16.0), icon, bundle ID, and signing team as in CI. Windows can generate and sync the project but cannot perform Xcode archiving or validate Apple signing.
