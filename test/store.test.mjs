import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createStore,nativeBridge,isFreeLevel,PRODUCT_ID,FREE_LEVELS_PER_BIOME} from '../dist/store.mjs';
import {campaigns} from '../dist/campaign-data.mjs';
import {loadSettings,saveSettings,haptic,DEFAULTS} from '../dist/settings.mjs';

// Test-only fake of the native WilderStore plugin. Never shipped in dist/.
function fakePlugin(o={}){
 const calls=[];let listener=null;
 const ent=()=>o.entitlement??{productId:PRODUCT_ID,owned:false,verified:false};
 return {calls,emit:r=>listener?.(r),plugin:{
  addListener:(n,f)=>{if(n==='entitlementsChanged')listener=f;},
  getProduct:async()=>{calls.push('getProduct');if(o.productError)throw new Error('offline');return o.product??{available:true,productId:PRODUCT_ID,price:'$2.99'};},
  getEntitlements:async()=>{calls.push('getEntitlements');if(o.entError)throw new Error('offline');return ent();},
  restore:async()=>{calls.push('restore');if(o.restoreError)throw new Error('offline');return o.restored??ent();},
  purchase:async()=>{calls.push('purchase');return o.purchase;}
 }};
}
const native=o=>{const f=fakePlugin(o);return {f,store:createStore({bridge:{platform:'android',plugin:f.plugin}})};};
const allLevels=Object.values(campaigns).flatMap(c=>c.stages.map(s=>s.index));

test('campaign still has 30 levels across 3 biomes',()=>{
 assert.equal(Object.keys(campaigns).length,3);
 assert.equal(allLevels.length,30);
});

test('browser build is the full game: every level playable without a store',()=>{
 const s=createStore({bridge:null});
 assert.equal(s.state.platform,'web');
 assert.ok(allLevels.every(i=>s.canPlay(i)));
});

test('nativeBridge only activates inside a native Capacitor runtime',()=>{
 assert.equal(nativeBridge({}),null);
 assert.equal(nativeBridge({Capacitor:{isNativePlatform:()=>false}}),null);
 const b=nativeBridge({Capacitor:{isNativePlatform:()=>true,getPlatform:()=>'ios',Plugins:{WilderStore:{x:1}}}});
 assert.equal(b.platform,'ios');assert.deepEqual(b.plugin,{x:1});
});

test('mobile: exactly 9 free levels (1-3 per biome), 21 locked',async()=>{
 const {store}=native();await store.init();
 assert.equal(FREE_LEVELS_PER_BIOME,3);
 const free=allLevels.filter(i=>store.canPlay(i)).length;
 assert.equal(free,9);assert.equal(allLevels.length-free,21);
 assert.ok([0,1,2].every(isFreeLevel)&&![3,4,9].some(isFreeLevel));
});

test('localized price comes from the store',async()=>{
 const {store}=native({product:{available:true,productId:PRODUCT_ID,price:'2,99 €'}});await store.init();
 assert.equal(store.state.price,'2,99 €');
});

test('verified purchase unlocks everything',async()=>{
 const {store}=native({purchase:{state:'purchased',productId:PRODUCT_ID,owned:true,verified:true}});
 await store.init();await store.purchase();
 assert.ok(store.state.owned);assert.ok(allLevels.every(i=>store.canPlay(i)));
});

for(const [name,purchase] of Object.entries({
 pending:{state:'pending',productId:PRODUCT_ID,owned:false,pending:true},
 cancelled:{state:'cancelled'},
 failed:{state:'failed',message:'nope'},
 unverified:{state:'purchased',productId:PRODUCT_ID,owned:true,verified:false},
 wrongProduct:{state:'purchased',productId:'other',owned:true,verified:true}
}))test(`${name} purchase never unlocks`,async()=>{
 const {store}=native({purchase});await store.init();await store.purchase();
 assert.equal(store.state.owned,false);assert.ok(store.isLocked(5));
 if(name==='pending')assert.ok(store.state.pending);
});

test('purchase that throws stays locked',async()=>{
 const f=fakePlugin();f.plugin.purchase=async()=>{throw new Error('boom');};
 const store=createStore({bridge:{platform:'ios',plugin:f.plugin}});await store.init();await store.purchase();
 assert.equal(store.state.owned,false);assert.equal(store.state.busy,false);
});

test('ownership is refreshed from the store at launch (reinstall)',async()=>{
 const {store}=native({entitlement:{productId:PRODUCT_ID,owned:true,verified:true}});
 await store.init();assert.ok(store.state.owned);
});

test('restore unlocks only verified ownership',async()=>{
 let r=native({restored:{productId:PRODUCT_ID,owned:true,verified:true}});await r.store.init();await r.store.restore();
 assert.ok(r.store.state.owned);
 r=native({restored:{productId:PRODUCT_ID,owned:false,verified:false}});await r.store.init();await r.store.restore();
 assert.equal(r.store.state.owned,false);assert.match(r.store.state.message,/No previous purchase/);
 r=native({restoreError:true});await r.store.init();await r.store.restore();
 assert.equal(r.store.state.owned,false);
});

test('refresh errors and offline product lookups never unlock',async()=>{
 const {store}=native({entError:true,productError:true});await store.init();
 assert.equal(store.state.owned,false);assert.equal(store.state.price,null);
});

test('pending purchase that completes later unlocks via store event; refund relocks',async()=>{
 const {store,f}=native({purchase:{state:'pending',productId:PRODUCT_ID,pending:true}});await store.init();await store.purchase();
 assert.equal(store.state.owned,false);
 f.emit({productId:PRODUCT_ID,owned:true,verified:true});assert.ok(store.state.owned);
 f.emit({productId:PRODUCT_ID,owned:false,verified:false});assert.equal(store.state.owned,false);
});

test('ownership is never read from localStorage',()=>{
 const src=readFileSync(new URL('../dist/store.mjs',import.meta.url),'utf8');
 assert.ok(!/localStorage/.test(src.replace(/\/\/.*$/gm,'')));
});

test('no store mocks ship in the web build',()=>{
 const dir=new URL('../dist/',import.meta.url);
 for(const f of readdirSync(dir).filter(f=>/\.(mjs|js|html)$/.test(f))){
  const src=readFileSync(new URL(f,dir),'utf8');
  assert.ok(!/fakePlugin|mockStore|isNativePlatform:\s*\(\)\s*=>\s*true/.test(src),f+' contains a store mock');
 }
});

test('settings persist and haptics respect the toggle',()=>{
 const mem={};const storage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v;}};
 const s=loadSettings(storage,()=>({matches:false}));assert.deepEqual(s,DEFAULTS);
 s.sound=false;s.reducedMotion=true;saveSettings(s,storage);
 const again=loadSettings(storage,()=>({matches:false}));assert.equal(again.sound,false);assert.equal(again.reducedMotion,true);
 assert.equal(loadSettings({getItem:()=>null},()=>({matches:true})).reducedMotion,true);
 let buzz=0;const g={navigator:{vibrate:()=>{buzz++;}}};
 assert.equal(haptic({haptics:false},'light',g),false);assert.equal(buzz,0);
 assert.equal(haptic({haptics:true},'light',g),true);assert.equal(buzz,1);
});
