import type { PluginListenerHandle } from '@capacitor/core';

export type ProductId = 'full_game_unlock';
export interface ProductOptions { productId?: ProductId }
export type StoreProduct =
  | { available: false; productId: ProductId }
  | { available: true; productId: ProductId; title: string; price: string };
export interface Entitlement {
  productId: ProductId;
  owned: boolean;
  verified: boolean;
  pending: boolean;
}
export interface PurchaseResult extends Entitlement {
  state: 'purchased' | 'cancelled' | 'pending' | 'failed';
  message?: string;
}
export interface WilderStorePlugin {
  getProduct(options?: ProductOptions): Promise<StoreProduct>;
  getEntitlements(options?: ProductOptions): Promise<Entitlement>;
  purchase(options?: ProductOptions): Promise<PurchaseResult>;
  restore(options?: ProductOptions): Promise<Entitlement>;
  addListener(event: 'entitlementsChanged', callback: (result: Entitlement) => void): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}
export const WilderStore: WilderStorePlugin;
