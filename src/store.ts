import type { Entitlement, WilderStorePlugin } from '@wilderroll/capacitor-store';

// Full-game entitlement for Wilder Roll.
//
// One codebase, three builds:
// - Browser (Vite development, the hosted playtest): no store exists, so all
//   30 levels are playable. No credentials are needed.
// - iOS / Android (Capacitor): levels 1-3 of each biome are free. Levels 4-10
//   unlock only when the native store plugin reports a VERIFIED, OWNED
//   non-consumable purchase (StoreKit 2 verified transaction / Google Play
//   purchase in PURCHASED state that passed signature verification).
//
// Ownership is never cached in localStorage: a tampered save can't unlock
// anything. StoreKit 2 and Play Billing both answer from their own on-device
// caches, so verified ownership still works offline.

export const PRODUCT_ID='full_game_unlock';
export const FREE_LEVELS_PER_BIOME=3;
export const isFreeLevel=(index: number)=>index<FREE_LEVELS_PER_BIOME;

interface NativeRuntime {
 isNativePlatform?: () => boolean;
 getPlatform?: () => string;
 Plugins?: { WilderStore?: WilderStorePlugin };
 registerPlugin?: (name: 'WilderStore') => WilderStorePlugin;
}
type GlobalWithCapacitor = typeof globalThis & { Capacitor?: NativeRuntime };
type StoreBridge = { platform: string; plugin: WilderStorePlugin | null };
interface StoreState {
 platform: string;
 owned: boolean;
 pending: boolean;
 busy: boolean;
 price: string | null;
 available: boolean;
 message: string;
}
// Locate the Capacitor runtime bridge. Keep pure web store-free.
export function nativeBridge(g: GlobalWithCapacitor=globalThis): StoreBridge | null{
 const cap=g.Capacitor;
 if(!cap||typeof cap.isNativePlatform!=='function'||!cap.isNativePlatform())return null;
 const platform=cap.getPlatform?.()||'native';
 const plugin=cap.Plugins?.WilderStore||(typeof cap.registerPlugin==='function'?cap.registerPlugin('WilderStore'):null);
 return {platform,plugin};
}

export function createStore({bridge=nativeBridge()}: {bridge?: StoreBridge | null}={}){
 const listeners=new Set<(state: StoreState)=>void>();
 const state: StoreState={
  platform:bridge?bridge.platform:'web',
  // 'web' builds are complete games; native builds start locked.
  owned:!bridge,
  pending:false,
  busy:false,
  price:null,
  available:!bridge,
  message:''
 };
 const plugin=bridge?.plugin||null;
 const emit=()=>{for(const f of listeners)try{f(state);}catch(e){console.error(e);}};
 const set=(patch: Partial<StoreState>)=>{Object.assign(state,patch);emit();};
 // Only a verified, owned entitlement unlocks. Anything else keeps the lock.
 function applyEntitlement(r: Entitlement){
  if(!r||typeof r!=='object')return;
  const owned=r.owned===true&&r.verified===true&&r.productId===PRODUCT_ID;
  set({owned,pending:!owned&&r.pending===true});
 }
 const api={
  state,
  get isNative(){return !!bridge;},
  canPlay(index: number){return state.owned||isFreeLevel(index);},
  isLocked(index: number){return !api.canPlay(index);},
  subscribe(f: (state: StoreState)=>void){listeners.add(f);return ()=>listeners.delete(f);},
  async init(){
   if(!bridge)return state;
   if(!plugin){set({available:false,message:'The store is not available on this device.'});return state;}
   try{
    void Promise.resolve(plugin.addListener?.('entitlementsChanged',r=>applyEntitlement(r))).catch(()=>{});
   }catch{}
   await Promise.all([api.loadProduct(),api.refresh()]);
   return state;
  },
  async loadProduct(){
   if(!plugin)return;
   try{
    const p=await plugin.getProduct({productId:PRODUCT_ID});
    // Only show the store's own localized price string.
    set({price:p?.available&&typeof p.price==='string'&&p.price?p.price:null,available:!!p?.available,
     message:p?.available?'':'The full game is not available in the store right now.'});
   }catch(e){set({available:false,price:null,message:'Could not reach the store. Check your connection and try again.'});}
  },
  // Re-read ownership from the platform (launch, resume, after reinstall).
  async refresh(){
   if(!plugin)return state;
   try{applyEntitlement(await plugin.getEntitlements({productId:PRODUCT_ID}));}
   catch{/* Keep the current state; never unlock on error. */}
   return state;
  },
  async purchase(){
   if(!plugin||state.busy||state.owned)return state;
   set({busy:true,message:''});
   try{
    const r=await plugin.purchase({productId:PRODUCT_ID});
    if(r?.state==='purchased'){applyEntitlement(r);if(!state.owned)set({message:'The purchase could not be verified. Nothing was unlocked.'});}
    else if(r?.state==='pending')set({pending:true,message:'Your purchase is pending. The levels unlock once the store confirms payment.'});
    else if(r?.state==='cancelled')set({message:''});
    else set({message:r?.message||'The purchase did not complete.'});
   }catch(e){set({message:'The purchase did not complete. '+(e instanceof Error?e.message:'')});}
   finally{set({busy:false});}
   return state;
  },
  async restore(){
   if(!plugin||state.busy)return state;
   set({busy:true,message:''});
   try{
    applyEntitlement(await plugin.restore({productId:PRODUCT_ID}));
    set({message:state.owned?'Purchase restored. All levels are unlocked.':'No previous purchase was found for this account.'});
   }catch(e){set({message:'Could not restore purchases. Check your connection and try again.'});}
   finally{set({busy:false});}
   return state;
  }
 };
 return api;
}
