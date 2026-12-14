import Foundation
import Capacitor
import StoreKit

/// StoreKit 2 bridge for the single non-consumable "Unlock Full Game" product.
///
/// Ownership is reported only for transactions that StoreKit has cryptographically
/// verified (`VerificationResult.verified`), that match the product ID and that
/// have not been revoked/refunded. Pending (Ask to Buy), cancelled and unverified
/// results never unlock anything.
@objc(WilderStorePlugin)
public class WilderStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WilderStorePlugin"
    public let jsName = "WilderStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getProduct", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getEntitlements", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]

    static let productId = "full_game_unlock"
    private var updatesTask: Task<Void, Never>?

    override public func load() {
        // Transactions that complete outside a purchase call (Ask to Buy approval,
        // purchases on another device, refunds) arrive here.
        updatesTask = Task.detached { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let transaction) = result, transaction.productID == Self.productId {
                    await transaction.finish()
                }
                guard let self else { return }
                let state = await Self.entitlement(for: Self.productId)
                self.notifyListeners("entitlementsChanged", data: state)
            }
        }
    }

    deinit { updatesTask?.cancel() }

    private func requestedId(_ call: CAPPluginCall) -> String? {
        let id = call.getString("productId") ?? Self.productId
        return id == Self.productId ? id : nil
    }

    static func entitlement(for productId: String) async -> [String: Any] {
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result,
               transaction.productID == productId,
               transaction.revocationDate == nil {
                return ["productId": productId, "owned": true, "verified": true, "pending": false]
            }
        }
        return ["productId": productId, "owned": false, "verified": false, "pending": false]
    }

    @objc func getProduct(_ call: CAPPluginCall) {
        guard let id = requestedId(call) else { call.reject("Unknown product"); return }
        Task {
            do {
                if let product = try await Product.products(for: [id]).first {
                    // displayPrice is already localized for the user's storefront.
                    call.resolve(["available": true, "productId": product.id,
                                  "price": product.displayPrice, "title": product.displayName])
                } else {
                    call.resolve(["available": false, "productId": id])
                }
            } catch {
                call.reject("Could not load product: \(error.localizedDescription)")
            }
        }
    }

    @objc func getEntitlements(_ call: CAPPluginCall) {
        guard let id = requestedId(call) else { call.reject("Unknown product"); return }
        Task { call.resolve(await Self.entitlement(for: id)) }
    }

    @objc func restore(_ call: CAPPluginCall) {
        guard let id = requestedId(call) else { call.reject("Unknown product"); return }
        Task {
            do {
                // Forces a sync with the App Store (may prompt the user to sign in).
                try await AppStore.sync()
            } catch {
                call.reject("Restore failed: \(error.localizedDescription)")
                return
            }
            call.resolve(await Self.entitlement(for: id))
        }
    }

    private func purchaseFailureState(_ state: String, id: String, message: String? = nil) -> [String: Any] {
        var result: [String: Any] = ["state": state, "productId": id, "owned": false, "verified": false, "pending": state == "pending"]
        if let message { result["message"] = message }
        return result
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = requestedId(call) else { call.reject("Unknown product"); return }
        Task {
            do {
                guard let product = try await Product.products(for: [id]).first else {
                    call.resolve(purchaseFailureState("failed", id: id, message: "Product not available"))
                    return
                }
                let result = try await product.purchase()
                switch result {
                case .success(let verification):
                    switch verification {
                    case .verified(let transaction):
                        await transaction.finish()
                        let owned = transaction.productID == id && transaction.revocationDate == nil
                        call.resolve(["state": "purchased", "productId": id, "owned": owned, "verified": owned, "pending": false])
                    case .unverified(_, let error):
                        call.resolve(purchaseFailureState("failed", id: id, message: "Purchase could not be verified: \(error.localizedDescription)"))
                    }
                case .pending:
                    call.resolve(["state": "pending", "productId": id, "owned": false, "verified": false, "pending": true])
                case .userCancelled:
                    call.resolve(purchaseFailureState("cancelled", id: id))
                @unknown default:
                    call.resolve(purchaseFailureState("failed", id: id))
                }
            } catch {
                call.resolve(purchaseFailureState("failed", id: id, message: error.localizedDescription))
            }
        }
    }
}
