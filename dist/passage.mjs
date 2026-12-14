import {Vector3,CatmullRomCurve3} from './vendor/three.module.min.js';
import {spine} from './terrain.mjs';

// Both mouths are on the exterior track. The gallery loops around the core.
export function gallery(key,p,q){
 const [cx,cz]=spine(key,(p[1]+q[1])/2);
 const middle=new Vector3(cx,(p[1]+q[1])/2,cz);
 const out=new Vector3(p[0]-cx,0,p[2]-cz).normalize();
 const across=new Vector3(out.z,0,-out.x);
 if(across.dot(new Vector3().subVectors(new Vector3(...q),new Vector3(...p)))<0)across.negate();
 const depth=Math.hypot(p[0]-cx,p[2]-cz);
 const pts=[new Vector3(...p)];
 for(let i=1;i<16;i++){
  const f=i/16,a=Math.PI*f;
  const radius=depth*(1-1.14*Math.sin(a));
  const side=-Math.sin(2*a)*depth*(key==='tree'?.39:key==='reef'?.26:.19);
  const v=middle.clone().addScaledVector(out,radius).addScaledVector(across,side);
  v.y=p[1]+(q[1]-p[1])*f+Math.sin(a)*(key==='peak'?-47:key==='reef'?30*Math.sin(4*a):16);
  pts.push(v);
 }
 pts.push(new Vector3(...q));
 const curve=new CatmullRomCurve3(pts);curve.arcLengthDivisions=700;
 return {curve,key,length:curve.getLength(),name:{tree:'Heartwood escapement',peak:'Glacier turbine',reef:'Pearl siphon'}[key]};
}
export const aperture=(time,i)=>.5-.5*Math.cos(time*3.1+i*1.6);
export function advance(r,dt){
 const b=r.gate.bore,a=r.axis;
 if(b.key==='tree'){
  // Reversing pawls. Each half stroke lifts one tooth and lowers the next.
  const tooth=Math.floor(a.x*4);
  if(r.down===(tooth%2===0))a.x=Math.min((tooth+1)/4,a.x+dt*.18);
 }else if(b.key==='peak'){
  // Squeeze the brake to wind the spring. Release to coast through the iris.
  if(r.down)a.wound=true;
  if(!a.wound)return;
  a.v=Math.max(0,Math.min(.122,a.v+dt*(r.down?-.96:.39)));
  const next=a.x+a.v*dt;
  for(let i=1;i<=3;i++)if(a.x<i/4&&next>=i/4&&aperture(r.age,i)<.42){
   a.v=0;a.wound=false;return;
  }
  if(Math.floor(next*4)>Math.floor(a.x*4))a.wound=false;
  a.x=next;
 }else{
  // Flexible bellows. Let the membrane refill between strokes.
  a.v*=Math.exp(-dt*1.58);
  a.x+=a.v*dt;
 }
 a.x=Math.min(1,a.x);
 r.pos=b.curve.getPointAt(a.x).toArray();
 if(a.x>=1)r.pass();
}
// Keep the regular orbit and cut only the foreground, like a moving
// section through a sculpture. Ease the cut in and out at the two mouths.
export function sectionDepth(b,x,distance){
 if(!b)return 1;
 const t=Math.min(1,Math.min(x,1-x)*b.length/6);
 return 1+(distance-2.91)*t*t*(3-2*t);
}
