# Wilder Store Capacitor plugin

A private local npm package, linked by the root package.json. Run `npm ci` and
`npm run cap:sync` from the game root. Sync adds the Android library and Swift package
automatically; do not manually register a second copy. The iOS package shares the
app's installed Capacitor SDK through CapApp-SPM's generated symlink.

The bridge remains WilderStore with getProduct, getEntitlements, purchase,
restore and the entitlementsChanged event. The typed adapter can be imported
by bundled code; web gameplay never calls the native purchase APIs.

Android uses asynchronous Play Billing 9.2.1 callbacks and local RSA verification.
Set wilderPlayPublicKey in your local Gradle properties, or WILDER_PLAY_PUBLIC_KEY
in the build environment. An absent key fails closed. iOS uses StoreKit 2 Tasks,
verified current entitlements and transaction updates. Purchase success alone,
unverified data, pending purchases and wrong product IDs do not grant access.

No validation backend is implemented and no receipt/token is sent or exposed to
the WebView. If platform or cross-device requirements later justify a server,
extend the native verified-transaction boundary: Apple signed JWS or a Google
purchase token goes to an authenticated, user-owned backend. The backend must
independently verify per-store app identity, product, state and revocation against
the official store APIs; deduplicate transaction IDs/tokens, keep credentials
server-side, and return an entitlement decision, never raw receipts. Store
approval and sandbox purchase/restore/refund tests still require signed devices.

References: [Play Billing deadlines](https://developer.android.com/google/play/billing/deprecation-faq),
[StoreKit verification](https://developer.apple.com/documentation/storekit/transaction),
[Capacitor SPM](https://capacitorjs.com/docs/ios/spm).
