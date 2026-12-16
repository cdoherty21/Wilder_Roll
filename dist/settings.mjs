// Player settings, stored locally. Haptics use the native Capacitor plugin in
// the app builds and the Vibration API where a browser supports it.
const KEY='wilderroll-settings-1';
// Sandboxed frames can throw on merely touching localStorage.
const local=()=>{try{return globalThis.localStorage;}catch{return null;}};
export const DEFAULTS={sound:true,haptics:true,reducedMotion:false,timer:true,ghost:true};
export function loadSettings(storage=local(),media=globalThis.matchMedia){
 let stored={};
 try{stored=JSON.parse(storage?.getItem(KEY)||'{}')||{};}catch{}
 const out={...DEFAULTS};
 try{if(media&&media('(prefers-reduced-motion: reduce)').matches)out.reducedMotion=true;}catch{}
 for(const k of Object.keys(DEFAULTS))if(typeof stored[k]==='boolean')out[k]=stored[k];
 return out;
}
export function saveSettings(s,storage=local()){
 try{storage?.setItem(KEY,JSON.stringify(Object.fromEntries(Object.keys(DEFAULTS).map(k=>[k,!!s[k]]))));}catch{}
}
const patterns={light:8,catch:12,success:[10,40,18],warning:[22]};
export function haptic(settings,kind='light',g=globalThis){
 if(!settings?.haptics)return false;
 try{
  const H=g.Capacitor?.isNativePlatform?.()?g.Capacitor.Plugins?.Haptics:null;
  if(H){
   if(kind==='success')H.notification?.({type:'SUCCESS'});
   else if(kind==='warning')H.notification?.({type:'WARNING'});
   else H.impact?.({style:kind==='catch'?'MEDIUM':'LIGHT'});
   return true;
  }
  if(typeof g.navigator?.vibrate==='function'){g.navigator.vibrate(patterns[kind]??8);return true;}
 }catch{}
 return false;
}
