# Wilder Roll release checklist (Windows-first)

One shared source tree in `src/` generates `dist/` for all three builds:

| Build | How it runs | Levels |
|---|---|---|
| Browser playtest | `npm ci`, then `npm run dev`, open http://localhost:8000 | All 30, no store, no credentials |
| Android (Google Play) | Capacitor wraps the same `dist/` files, bundled in the APK/AAB (works offline) | Levels 1–3 of each biome free (9). The other 21 need the one-time "Unlock Full Game" |
| iOS (App Store) | Same as Android; Xcode project in `ios/App` (Swift Package Manager, no CocoaPods) | Same as Android |

Store product, identical on both stores:

| Field | Value |
|---|---|
| Product ID | `full_game_unlock` |
| Type | Android: one-time product. iOS: **Non-Consumable** |
| Price | USD 2.99. Each store localizes the price, and the game only shows the store's own price string |
| App ID / bundle ID | `com.wilderroll.game` (set in `capacitor.config.json`, `android/app/build.gradle`, the Xcode project). Choose your final ID **before** the first upload: neither store lets you change it afterwards |

Requirements checked against official docs on 2026-12-13:

- **Google Play target API:** new apps and updates must target Android 16 (API 36) or higher (deadline 2026-08-31; extensions ran to 2026-11-01). This project targets and compiles against **API 37** (Capacitor 9 defaults). Source: developer.android.com/google/play/requirements/target-sdk
- **Play Billing Library:** v7 stopped being accepted for new apps and updates on 2026-08-31, and v8 is accepted until 2027-08-31. This project uses **9.2.1** (released 2026-12-08). Sources: developer.android.com/google/play/billing/deprecation-faq and the release notes
- **Apple:** since 2026-04-28, uploads must be built with **Xcode 26+ / iOS 26 SDK**. From April 2027, App Store Connect requires the **iOS 27 SDK** and a minimum deployment target of iOS 15. The project's deployment target is iOS 16. Sources: developer.apple.com/news/upcoming-requirements and developer.apple.com/app-store/submitting
- **Capacitor 9.2** CLI requires **Node.js 24+**. I couldn't load capacitorjs.com from the build environment, so this came from the CLI's own error message.

---

## Status

### Done and verified (in the cloud build container, Linux)
- [x] Browser build plays through to a finish, using only real keyboard input (`test/browser/playthrough.cjs`).
- [x] Unit tests (`npm test`) cover: 30 levels / 3 biomes; 9 free and 21 locked on mobile; all levels in the browser; localized price; verified purchase unlocks; pending, cancelled, failed, unverified and wrong-product purchases never unlock; restore; reinstall refresh; offline errors stay locked; a pending purchase completing later; no store mocks inside `dist/`; ownership never read from localStorage; settings persistence.
- [x] Mobile paywall UI, tested in a desktop browser with a test-only fake store (`test/browser/paywall.cjs`). Checked: lock badges, localized price button, Restore purchases, "Try another biome", unlocking after purchase, pause and settings.
- [x] `android/`: Gradle `assembleDebug` builds `app-debug.apk`, and `bundleRelease` builds an **unsigned** `app-release.aab`. The APK manifest shows targetSdk 37, the `com.android.vending.BILLING` permission, and the game files bundled inside the app.
- [ ] Rebuild the relocated Play Billing 9.2.1 plugin. The pre-extraction plugin compiled; the new library is registered by Capacitor sync, but needs a native compile before release.
- [x] Showcase levels (Redwood 3, Ocean 3, Alpine 1) play in the browser to a finish, with keyboard input, in every variant: safe and risky root-bridge crossings, a missed flick, both reef shelves, a successful and a failed ice-bridge crossing, and the secret hollow route (clue found by orbiting, route chosen with H, Heartwood finish still unlocked and equippable after a reload) (`test/browser/showcase.cjs`).
- [x] Full Biome Run, Watch the Climb and the signature finishes in the browser (`test/browser/climb.cjs`); see the PR notes for what each check covered. Unit tests cover the 10-clear unlock, old saves, free vs paid access, continuous handoffs, clean vs assisted records, exact input replay, and the cinematic not changing storage.
- [ ] After `npm run cap:sync`, rebuild the APK so the new files are bundled (the APK built for the store prep predates the showcases).

### Needs a Windows PC with Android Studio, or an Android device (not verifiable in the container: no emulator/KVM)
- [ ] Install the debug APK on a phone or emulator and play levels 1–3 of each biome. Check that levels 4–10 show the paywall, that pause/resume works after switching apps, and that the game plays in airplane mode.
- [ ] Touch feel on small screens: tap, hold and release; two-finger look during play; drag/pinch on the map.
- [ ] Haptics on a real device (`@capacitor/haptics`): light pulses on clean catches and landings, a success pattern at finishes. **Not felt on any device yet;** on iOS they are unverified until someone tests them on an iPhone.
- [ ] Performance of the showcases, the Full Biome Run (two tracks visible at once) and the finales on a low-end Android phone and an older laptop. The game drops its pixel ratio when frames are slow, but only a software renderer was measured here, which says little about real devices. iOS performance is unverified.
- [ ] Listen to the new sounds (wood, ice, underwater/surface) on phone speakers. They were only checked for errors in the container, which has no audio output.

### Needs store accounts (you enroll; nothing here was purchased or registered)
- [ ] Google Play Console developer account. Apple Developer Program membership (needed for anything iOS beyond a simulator).
- [ ] Create the products (see Product above) and the store listings.
- [ ] Get the Play licensing public key for purchase signature checks.

### Needs device or sandbox testing
- [ ] Google Play purchase, cancellation, pending purchase (use the "slow test card" options), refund, and reinstall + restore, using license testers on an internal or closed testing track.
- [ ] StoreKit sandbox: purchase, Ask to Buy (pending), cancel, Restore Purchases, delete + reinstall.
- [ ] Frame rate on a mid-range Android phone and an iPhone with the diorama worlds (`dist/diorama.mjs`: instanced cliffs, pines, corals and kelp, plus glow sprites and point lights). Only checked in software-rendered headless Chromium, which is slow anyway, so real-device performance is unknown. If it struggles, lower the counts in `diorama.mjs` first.

### Needs a Mac
- [ ] Build, sign, archive and upload the iOS app. **iOS has not been built yet.** The Swift code (`packages/capacitor-store/ios/Sources/WilderStorePlugin/WilderStorePlugin.swift`, `CapacitorView.swift`) has never been compiled. Nothing about iOS should be called launch-ready until it has been built in Xcode and tested on an iPhone.

---

## 1. Everyday Windows workflow

Prerequisites: Python 3 (browser playtest only); Node.js 24 LTS; Android Studio (current stable, with its bundled JDK and Android SDK Platform 37).

```powershell
# Browser playtest (no Node needed)
py -m http.server 8000 --directory dist

# One-time setup for the mobile builds
npm ci
npm test

# After every change in dist/: copy the web files into the native projects
npx cap sync
```

## 2. Android builds (Windows)

```powershell
npx cap sync android
cd android
.\gradlew.bat assembleDebug      # -> app\build\outputs\apk\debug\app-debug.apk
.\gradlew.bat bundleRelease      # -> app\build\outputs\bundle\release\app-release.aab
```
Or open it in Android Studio with `npx cap open android`, then use **Build > Build App Bundle(s) / APK(s)**.

Install the debug APK on a USB-connected phone (with Developer options and USB debugging on): `adb install -r app\build\outputs\apk\debug\app-debug.apk`.

### Play licensing key (required for purchases to verify)
In Play Console, go to **Monetize with Play > Monetization setup** and copy the Base64 licensing key. Put it in `%USERPROFILE%\.gradle\gradle.properties`, which is outside the repo:
```
wilderPlayPublicKey=MIIBIjANBgkq...
```
Without the key, every purchase fails verification and nothing unlocks. That's deliberate: there's no insecure fallback.

### Upload key and signing
```powershell
keytool -genkeypair -v -keystore wilderroll-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```
Keep the `.jks` file and its passwords **outside the repo** and back them up. Create `android\keystore.properties`, which is git-ignored:
```
storeFile=C:/Users/YOU/keys/wilderroll-upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```
`bundleRelease` then produces a signed AAB. Enroll in **Play App Signing** when you create the app, so Google holds the app signing key and yours is only the upload key.

### Play Console steps
1. Create the app. Its package name is `com.wilderroll.game` unless you change it first.
2. **Monetize > Products > One-time products**: create `full_game_unlock` at 2.99 USD and activate it. Play only shows products once an AAB containing the Billing library has been uploaded to a track.
3. **Testing > Internal testing**: upload the signed AAB and add testers. Under **Settings > License testing**, add the same Gmail accounts so purchases are free test purchases.
4. **Closed testing**: newer personal developer accounts must run a closed test with a minimum number of opted-in testers for a minimum number of days before production access. Check the exact figures in Play Console, which shows them for your account.
5. Fill in the app content forms. **Data safety**: the game collects no user data and has no accounts, ads or analytics; purchases are processed by Google Play. **Content rating**: the IARC questionnaire (a non-violent puzzle game; expect Everyone / PEGI 3). **Target audience**, **Ads: no**. **Privacy policy URL** (see `docs/PRIVACY.md`, which you can host yourself).
6. Store listing: a 512×512 icon, a 1024×500 feature graphic, at least 2 phone screenshots, and short and full descriptions.

## 3. iOS on a Mac (later)

Requirements: macOS with **Xcode 26 or later** (Xcode 27 / iOS 27 SDK once Apple's April 2027 rule starts), Node 24, and an Apple Developer Program membership.

```bash
git clone https://github.com/cdoherty21/Wilder_Roll.git && cd Wilder_Roll
git checkout <this branch>
npm ci
npm test
npx cap sync ios          # copies dist/ into ios/App/App/public (SPM, no pod install)
npx cap open ios          # opens ios/App/App.xcodeproj
```
In Xcode:
1. Select the **App** target, then **Signing & Capabilities**: choose your Team, keep "Automatically manage signing" on, and set the bundle ID.
2. **+ Capability > In-App Purchase**.
3. Build to a real iPhone. On the iPhone, go to **Settings > Developer > Sandbox Apple Account** and sign in with a sandbox tester (created in App Store Connect > Users and Access > Sandbox). Test purchase, cancel, Ask to Buy, Restore Purchases, and delete + reinstall + Restore.

Archive and upload, either from the command line:
```bash
# Put your Team ID in ios/ExportOptions.plist first
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/WilderRoll.xcarchive \
  -allowProvisioningUpdates archive
xcodebuild -exportArchive -archivePath build/WilderRoll.xcarchive \
  -exportOptionsPlist ios/ExportOptions.plist -exportPath build/export -allowProvisioningUpdates
```
Then upload `build/export/App.ipa` with Apple's **Transporter** app. Alternatively, in Xcode use **Product > Archive**, then **Organizer > Distribute App > App Store Connect > Upload**.

App Store Connect:
1. Create the app record with the bundle ID.
2. **Monetization > In-App Purchases**: create a **Non-Consumable**, `full_game_unlock`, priced at USD 2.99. Add its review screenshot and notes, and attach it to the first version submission.
3. **TestFlight**: once the build finishes processing, add internal testers. TestFlight purchases use the sandbox.
4. **App Privacy**: Data Not Collected. Privacy policy URL. **Age rating** questionnaire (expect 4+).
5. Screenshots: at least the 6.9-inch iPhone set (for example 1320×2868); App Store Connect lists the accepted sizes. Description, keywords, support URL.
6. App Review notes: "Levels 1–3 of each biome are free. 'Unlock Full Game' (non-consumable) unlocks the remaining 21 levels. Restore Purchases is on the locked-level panel and in Settings." Then submit for review.

## 4. Purchase security: what is and isn't done

Implemented and tested locally:
- **iOS:** StoreKit 2. A level unlocks only for `VerificationResult.verified` transactions that match `full_game_unlock` and haven't been revoked. Ownership is read from `Transaction.currentEntitlements` at launch and resume, so it survives a reinstall, and `Transaction.updates` handles Ask to Buy, refunds and other devices. Restore calls `AppStore.sync()`.
- **Android:** Billing 9.2.1. A level unlocks only for `PURCHASED` purchases of `full_game_unlock` whose signature verifies against your Play licensing key. Pending purchases are reported but don't unlock. Verified purchases are **acknowledged and never consumed**. Ownership is re-queried with `queryPurchasesAsync` at launch, on resume and on restore.
- Ownership is never cached in localStorage, and the browser build has no store code path that could unlock anything.

**Not implemented (needs a backend and credentials; no paid service was set up):** server-side verification through the Google Play Developer API (`purchases.products.get`, which needs a service account) or the App Store Server API (which needs an In-App Purchase key). Verifying on the device, as this app does, is Google's documented minimum for client-only apps and is standard for StoreKit 2. A modified, rooted or jailbroken device could still bypass client-side checks. If that matters later, add a small verification server and have the plugin ask it before unlocking.

## 5. Assets still to make
- App icon: the Capacitor placeholder icons are still in place. Replace `android/app/src/main/res/mipmap-*` and `ios/App/App/Assets.xcassets/AppIcon.appiconset` (a 1024×1024 PNG with no transparency for iOS), for example with `npx @capacitor/assets generate` from a 1024 px source.
- Splash screens (the same tool generates them), the store screenshots and the feature graphic.
