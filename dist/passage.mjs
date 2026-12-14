import {Vector3,CatmullRomCurve3} from './vendor/three.module.min.js';
import {spine} from './terrain.mjs';

// Both mouths are on the exterior track. The gallery loops around the core.
export function gallery(key,p,q){
 if(key==='tree'){
  const pts=[0,.22,.5,.78,1].map(t=>{
   const v=new Vector3(...p).lerp(new Vector3(...q),t);
   v.y-=Math.sin(Math.PI*t)*6;
   return v;
  });
  const curve=new CatmullRomCurve3(pts);
  return {curve,key,length:curve.getLength(),name:'Heartwood cradle'};
 }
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
  const side=-Math.sin(2*a)*depth*(key==='reef'?.26:.19);
  const v=middle.clone().addScaledVector(out,radius).addScaledVector(across,side);
  v.y=p[1]+(q[1]-p[1])*f+Math.sin(a)*(key==='peak'?-47:key==='reef'?30*Math.sin(4*a):16);
  pts.push(v);
 }
 pts.push(new Vector3(...q));
 const curve=new CatmullRomCurve3(pts);curve.arcLengthDivisions=700;
 return {curve,key,length:curve.getLength(),name:{peak:'Glacier turbine',reef:'Pearl siphon'}[key]};
}
export const aperture=(time,i)=>.5-.5*Math.cos(time*3.1+i*1.6);
export function advance(r,dt){
 const b=r.gate.bore,a=r.axis;
 if(b.key==='tree'){
  // The winch hauls a loose marble. Acceleration and the slope of the
  // cable tilt the tray. Let it coast to bring the marble back to centre.
  if(!r.down&&!a.started)return;
  a.started=true;
  const pitch=.46*Math.sin(4*Math.PI*a.x+.6);
  const force=(r.down?1.55:-1.28)+pitch;
  a.v+=(force-2.35*a.v)*dt;
  a.roll=(a.roll||0)+a.v*dt;
  a.x=Math.max(0,a.x+dt*(.114+.154*a.v));
  if(Math.abs(a.roll)>.39){r.fail('Rolled off the cradle');return;}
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
 if(b.key==='tree'){
  const shift=a.roll*12*Math.min(1,(1-a.x)*24);
  const d=b.curve.getTangentAt(a.x);
  r.pos[0]-=d.x*shift;r.pos[2]-=d.z*shift;r.pos[1]-=shift*Math.sin(a.v*.65);
 }
 if(a.x>=1)r.pass();
}
// Keep the regular orbit and cut only the foreground, like a moving
// section through a sculpture. Ease the cut in and out at the two mouths.
export function sectionDepth(b,x,distance){
 if(!b||b.key==='tree')return 1;
 const t=Math.min(1,Math.min(x,1-x)*b.length/6);
 return 1+(distance-2.91)*t*t*(3-2*t);
}

// Pull in as the cradle emerges so the orbit clears the nearer limb.
export function cradleView(x){
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const turn=smooth((x-.75)/.25);
 const sweep=Math.sin(Math.PI*x);
 return {offset:.1-.69*Math.sin(Math.min(1,x/.73)*Math.PI)-3.1*turn,
  pitch:.21+.12*sweep,distance:97-41*smooth((x-.5)/.24)+33*turn};
}
