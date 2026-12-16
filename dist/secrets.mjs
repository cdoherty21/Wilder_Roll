// Where the three hidden marbles wait, and what earns each. Pure logic, no DOM.
import {leapPath,leapStart} from './drive.mjs';
import {spine,bearing} from './terrain.mjs';

// Hidden marbles. look: spot it by looking around, then finish the level.
// nerve: take the level's shortcut, whose leap passes through it.
// both: spot the sleeping clam to free the pearl onto the shortcut's leap.
export const SECRETS={
 acorn:{stage:'tree-6',mode:'look',gate:2,turn:-1.2,drop:.86,lift:10},
 glacier:{stage:'peak-5',mode:'nerve'},
 moonpearl:{stage:'reef-7',mode:'both',gate:0,turn:1.15,drop:.9,lift:6}
};
export const secretFor=stageId=>{for(const [id,x] of Object.entries(SECRETS))if(x.stage===stageId)return {id,...x};return null;};
const shortcutGate=s=>s.gates.findIndex(g=>g.shortcut);
// Where something hides beside a station: swung around the biome's axis, so
// the camera that follows the marble does not see it until the player looks.
export function hideout(s,x){
 const p=s.paths[x.gate].at(-1),[cx,cz]=spine(s.key,p[1]),a=bearing(s.key,p)+x.turn;
 const r=Math.hypot(p[0]-cx,p[2]-cz)*x.drop;
 return [cx+r*Math.sin(a),p[1]+x.lift,cz+r*Math.cos(a)];
}
export function secretPlaces(s){
 const x=secretFor(s.id);if(!x)return null;
 const out={id:x.id,mode:x.mode};
 if(x.mode!=='nerve')out.spot=hideout(s,x);
 if(x.mode!=='look'){
  const j=shortcutGate(s);out.gate=j;
  out.prize=leapPath(leapStart(s,j),s.paths[j+2][0],.5);
 }else out.prize=out.spot;
 return out;
}
// Whether this clear earns the secret (spotted: the player has found it by looking).
export function earnsSecret(s,run,spotted){
 const x=secretFor(s.id);if(!x||run.mode!=='won')return null;
 const leapt=run.leaps?.includes(shortcutGate(s));
 const ok=x.mode==='look'?spotted:x.mode==='nerve'?leapt:spotted&&leapt;
 return ok?x.id:null;
}
