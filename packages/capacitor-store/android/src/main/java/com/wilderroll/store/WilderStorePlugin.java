package com.wilderroll.store;

import android.text.TextUtils;
import android.util.Base64;
import android.util.Log;

import androidx.annotation.NonNull;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Collections;
import java.util.List;

/**
 * Google Play Billing bridge for the single non-consumable "Unlock Full Game" product.
 *
 * Ownership is reported only when a purchase for the product is in the PURCHASED
 * state AND its signature verifies against the app's Play licensing public key
 * (BuildConfig.PLAY_PUBLIC_KEY, supplied at build time, never committed).
 * Pending / cancelled / unverified purchases never unlock. Verified purchases are
 * acknowledged (never consumed) so they stay owned permanently.
 */
@CapacitorPlugin(name = "WilderStore")
public class WilderStorePlugin extends Plugin implements PurchasesUpdatedListener {
    static final String PRODUCT_ID = "full_game_unlock";
    private static final String TAG = "WilderStore";

    private BillingClient client;
    private ProductDetails details;
    private PluginCall purchaseCall;

    @Override
    public void load() {
        client = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
    }

    private interface Ready { void run(); }

    private void connected(PluginCall call, Ready ready) {
        if (client.isReady()) { ready.run(); return; }
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) ready.run();
                else call.reject("Google Play Billing unavailable: " + result.getDebugMessage());
            }
            @Override
            public void onBillingServiceDisconnected() { /* auto reconnection enabled */ }
        });
    }

    private boolean validId(PluginCall call) {
        if (!PRODUCT_ID.equals(call.getString("productId", PRODUCT_ID))) { call.reject("Unknown product"); return false; }
        return true;
    }

    private void loadDetails(PluginCall call, Ready then) {
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(PRODUCT_ID).setProductType(BillingClient.ProductType.INAPP).build()))
                .build();
        client.queryProductDetailsAsync(params, (result, queryResult) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                List<ProductDetails> list = queryResult.getProductDetailsList();
                details = list.isEmpty() ? null : list.get(0);
            }
            then.run();
        });
    }

    /** The base (non-promotional) one-time offer, or the first one offered. */
    private ProductDetails.OneTimePurchaseOfferDetails baseOffer() {
        if (details == null) return null;
        List<ProductDetails.OneTimePurchaseOfferDetails> offers = details.getOneTimePurchaseOfferDetailsList();
        if (offers == null || offers.isEmpty()) return null;
        for (ProductDetails.OneTimePurchaseOfferDetails o : offers) if (o.getOfferId() == null) return o;
        return offers.get(0);
    }

    @PluginMethod
    public void getProduct(PluginCall call) {
        if (!validId(call)) return;
        connected(call, () -> loadDetails(call, () -> {
            JSObject out = new JSObject();
            out.put("productId", PRODUCT_ID);
            ProductDetails.OneTimePurchaseOfferDetails offer = baseOffer();
            out.put("available", offer != null);
            if (offer != null) {
                out.put("price", offer.getFormattedPrice()); // localized by Play
                out.put("title", details.getName());
            }
            call.resolve(out);
        }));
    }

    @PluginMethod
    public void getEntitlements(PluginCall call) {
        if (!validId(call)) return;
        connected(call, () -> queryOwned(call));
    }

    @PluginMethod
    public void restore(PluginCall call) {
        // Play keeps purchases with the Google account; a fresh query is the restore.
        if (!validId(call)) return;
        connected(call, () -> queryOwned(call));
    }

    private void queryOwned(PluginCall call) {
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (result, purchases) -> {
                    if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        call.reject("Could not read purchases: " + result.getDebugMessage());
                        return;
                    }
                    call.resolve(evaluate(purchases));
                });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        if (!validId(call)) return;
        if (purchaseCall != null) { call.reject("A purchase is already in progress"); return; }
        connected(call, () -> loadDetails(call, () -> {
            ProductDetails.OneTimePurchaseOfferDetails offer = baseOffer();
            if (offer == null) {
                JSObject out = emptyEntitlement();
                out.put("state", "failed");
                out.put("message", "The product is not available.");
                call.resolve(out);
                return;
            }
            BillingFlowParams flow = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(Collections.singletonList(
                            BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details)
                                    .setOfferToken(offer.getOfferToken()).build()))
                    .build();
            purchaseCall = call;
            call.setKeepAlive(true);
            getActivity().runOnUiThread(() -> {
                BillingResult r = client.launchBillingFlow(getActivity(), flow);
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) finishPurchase(r.getResponseCode(), null, r.getDebugMessage());
            });
        }));
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        int code = result.getResponseCode();
        if (purchaseCall != null) {
            finishPurchase(code, purchases, result.getDebugMessage());
        } else if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            // e.g. a pending purchase that completed later.
            notifyListeners("entitlementsChanged", evaluate(purchases));
        }
    }

    private void finishPurchase(int code, List<Purchase> purchases, String debug) {
        PluginCall call = purchaseCall;
        purchaseCall = null;
        if (call == null) return;
        call.setKeepAlive(false);
        JSObject out;
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            out = evaluate(purchases);
            notifyListeners("entitlementsChanged", evaluateSnapshot(out));
            out.put("state", out.getBool("owned") ? "purchased" : out.getBool("pending") ? "pending" : "failed");
            if (!out.getBool("owned") && !out.getBool("pending")) out.put("message", "The purchase could not be verified.");
            call.resolve(out);
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            out = emptyEntitlement();
            out.put("state", "cancelled");
            call.resolve(out);
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            // Re-read and verify instead of trusting the response code.
            connected(call, () -> client.queryPurchasesAsync(
                    QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                    (r, list) -> {
                        if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                            call.reject("Could not verify an existing purchase");
                            return;
                        }
                        JSObject o = evaluate(list);
                        o.put("state", o.getBool("owned") ? "purchased" : "failed");
                        call.resolve(o);
                    }));
        } else {
            out = emptyEntitlement();
            out.put("state", "failed");
            out.put("message", TextUtils.isEmpty(debug) ? "The purchase did not complete." : debug);
            call.resolve(out);
        }
    }

    private static JSObject emptyEntitlement() {
        JSObject out = new JSObject();
        out.put("productId", PRODUCT_ID);
        out.put("owned", false);
        out.put("verified", false);
        out.put("pending", false);
        return out;
    }

    private static JSObject evaluateSnapshot(JSObject source) {
        JSObject snapshot = emptyEntitlement();
        snapshot.put("owned", source.getBool("owned"));
        snapshot.put("verified", source.getBool("verified"));
        snapshot.put("pending", source.getBool("pending"));
        return snapshot;
    }

    /** Builds the entitlement answer; acknowledges verified, unacknowledged purchases. */
    private JSObject evaluate(List<Purchase> purchases) {
        boolean owned = false, pending = false;
        if (purchases != null) {
            for (Purchase p : purchases) {
                if (!hasProduct(p)) continue;
                if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) { pending = true; continue; }
                if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
                if (!verifySignature(p.getOriginalJson(), p.getSignature())) {
                    Log.w(TAG, "Ignoring purchase with an invalid or unverifiable signature");
                    continue;
                }
                owned = true;
                if (!p.isAcknowledged()) acknowledge(p);
            }
        }
        JSObject out = new JSObject();
        out.put("productId", PRODUCT_ID);
        out.put("owned", owned);
        out.put("verified", owned);
        out.put("pending", !owned && pending);
        return out;
    }

    private static boolean hasProduct(Purchase p) {
        List<Purchase.Product> products = p.getProductsList();
        if (products == null) return false;
        for (Purchase.Product product : products) if (PRODUCT_ID.equals(product.getProductId())) return true;
        return false;
    }

    private void acknowledge(Purchase p) {
        AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build();
        // Never consume: this is a permanent non-consumable. Retried on every refresh until it succeeds.
        client.acknowledgePurchase(params, r -> {
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) Log.w(TAG, "Acknowledge failed: " + r.getDebugMessage());
        });
    }

    /** RSA/SHA1 check against the Play Console licensing key. No key => nothing verifies. */
    static boolean verifySignature(String signedData, String signature) {
        String key = BuildConfig.PLAY_PUBLIC_KEY;
        if (TextUtils.isEmpty(key) || TextUtils.isEmpty(signedData) || TextUtils.isEmpty(signature)) return false;
        try {
            PublicKey publicKey = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.decode(key, Base64.DEFAULT)));
            Signature sig = Signature.getInstance("SHA1withRSA");
            sig.initVerify(publicKey);
            sig.update(signedData.getBytes("UTF-8"));
            return sig.verify(Base64.decode(signature, Base64.DEFAULT));
        } catch (Exception e) {
            Log.w(TAG, "Signature verification error", e);
            return false;
        }
    }
}
