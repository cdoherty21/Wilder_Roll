import type {Biome, Vec3} from './contracts.ts';
import {bearing,spine} from './terrain.ts';

// Shared with the diorama so the touchdown is on the actual plinth.
export const PLINTH={tree:330,peak:1440,reef:1190};
export function dropFrom(key: Biome,start: Vec3){
 const ground=key==='tree'?2.9:1.9;
 const height=Math.max(0,start[1]-ground),power=Math.min(1,Math.sqrt(height/1540));
 const duration=.44+Math.sqrt(height/220);
 const heading=bearing(key,start),[cx,cz]=spine(key,start[1]);
 const initial=Math.hypot(start[0]-cx,start[2]-cz),rim=PLINTH[key]-24;
 const bounce=.34+.28*power;
 function at(time: number): Vec3{
  if(time<=0)return [...start];
  const u=Math.min(1,time/duration),v=Math.min(1,Math.max(0,(time-duration)/bounce));
  const y=ground+height*(1-u*u)+4*u*(1-u)*(4+8*power)+Math.abs(Math.sin(v*2*Math.PI))*(1-v)*(6+18*power);
  // Clear the widening mountain and arc out past the branches before impact.
  const out=1-(1-u)**(key==='peak'?2:3);
  const a=heading+.19*power*u+.012*v;
  const r=initial+(rim-initial)*out;
  return [cx*(1-out)+r*Math.sin(a),y,cz*(1-out)+r*Math.cos(a)];
 }
 return {at,duration,power,bounce,heading,ground};
}
