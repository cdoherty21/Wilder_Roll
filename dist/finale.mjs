// Signature finishes at the top of each biome. They only ever start after the
// marble has finished (no inputs are needed), any input skips them, and with
// reduced motion the camera holds one calm framing instead of moving.
//   Redwood: warm canopy light through the crown, a wooden catch closes and rings
//            out, and the view tips down to the forest floor far below.
//   Alpine:  seen first from behind a waterfall, then the camera slips out past
//            the curtain and the valley opens up beneath.
//   Reef:    the marble rises and breaks the surface; muffled underwater clicks
//            give way to air and wind; the ripples are seen from above.
import * as T from './vendor/three.module.min.js';
import {spine} from './terrain.mjs';

const V=p=>new T.Vector3(...p);
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const add=(p,q,k=1)=>[p[0]+q[0]*k,p[1]+q[1]*k,p[2]+q[2]*k];
const DURATION={tree:7.5,peak:8,reef:8.5};

function stripes(color,alpha){
 const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');
 for(let i=0;i<60;i++){x.fillStyle=`rgba(${color},${(.15+Math.random()*.6)*alpha})`;x.fillRect(Math.random()*64,Math.random()*256,1+Math.random()*3,20+Math.random()*80);}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}

export function buildFinale(key,end,parent){
 const [cx,cz]=spine(key,end[1]);
 let out=[end[0]-cx,0,end[2]-cz];const l=Math.hypot(out[0],out[2])||1;out=[out[0]/l,0,out[2]/l];
 const side=[-out[2],0,out[0]],up=[0,1,0];
 const g=new T.Group();g.visible=false;parent.add(g);
 const f={key,end,out,side,group:g,active:false,t:0,duration:DURATION[key],events:new Set()};
 if(key==='tree'){
  // Light shafts through the canopy, and a two-armed wooden catch.
  const beam=new T.MeshBasicMaterial({color:0xffd58a,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  f.beams=[];for(let i=0;i<6;i++){const m=new T.Mesh(new T.CylinderGeometry(4,22,420,14,1,true),beam);
   m.position.copy(V(add(add(end,side,(i-2.5)*26),up,180)));m.rotation.z=.22*(i%2?1:-1);m.rotation.x=.18;g.add(m);f.beams.push(m);}
  const wood=new T.MeshStandardMaterial({color:0x9b5f33,roughness:.6});
  f.arms=[-1,1].map(k=>{const a=new T.Group();a.position.copy(V(add(end,[0,-1,0])));a.lookAt(V(add(end,out)));
   const arc=new T.Mesh(new T.TorusGeometry(4.6,.75,6,18,Math.PI*.9),wood);arc.rotation.y=Math.PI/2;arc.rotation.z=k>0?0:Math.PI;a.add(arc);g.add(a);a.userData.k=k;return a;});
  f.light=new T.PointLight(0xffc27a,0,600,1.2);f.light.position.copy(V(add(end,up,60)));g.add(f.light);
 }else if(key==='peak'){
  // A waterfall curtain between the camera and the finish (only exists during the finale).
  f.tex=stripes('235,250,255',1);f.tex.repeat.set(3,2);
  const fall=new T.Mesh(new T.PlaneGeometry(70,260),new T.MeshBasicMaterial({map:f.tex,color:0xdff6ff,transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide}));
  fall.position.copy(V(add(add(end,out,42),up,-40)));fall.lookAt(V(add(add(end,out,100),up,-40)));g.add(fall);f.fall=fall;
  const back=new T.Mesh(new T.PlaneGeometry(76,260),new T.MeshBasicMaterial({color:0xb7e4f5,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide}));
  back.position.copy(fall.position).add(V(out).multiplyScalar(3));back.quaternion.copy(fall.quaternion);g.add(back);
  f.mist=[];const mist=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false});
  for(let i=0;i<26;i++){const m=new T.Mesh(new T.SphereGeometry(1,8,6),mist);m.position.copy(V(add(add(add(end,out,44),up,-170),side,(Math.random()-.5)*70)));m.scale.setScalar(4+Math.random()*8);g.add(m);f.mist.push(m);}
 }else{
  // The sea surface above the top of the reef, and expanding ripples.
  f.surfaceY=end[1]+12;   // the permanent sea surface (dressing.mjs)
  const sea=new T.Mesh(new T.CircleGeometry(2600,48),new T.MeshStandardMaterial({color:0x8fe3f0,transparent:true,opacity:.55,roughness:.1,metalness:.1,side:T.DoubleSide,depthWrite:false}));
  sea.rotation.x=-Math.PI/2;sea.position.set(end[0],f.surfaceY+.2,end[2]);sea.scale.setScalar(.12);g.add(sea);f.sea=sea;   // a brighter patch where the marble breaks through
  f.ripples=[];const rm=()=>new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});
  for(let i=0;i<5;i++){const r=new T.Mesh(new T.TorusGeometry(1,.35,6,40),rm());r.rotation.x=Math.PI/2;r.position.set(end[0],f.surfaceY+.3,end[2]);g.add(r);f.ripples.push(r);}
  f.bubbles=[];const bm=new T.MeshBasicMaterial({color:0xd8ffff,transparent:true,opacity:.5,depthWrite:false});
  for(let i=0;i<14;i++){const b=new T.Mesh(new T.SphereGeometry(1,8,6),bm);b.visible=false;g.add(b);f.bubbles.push(b);}
 }
 f.start=({reducedMotion=false}={})=>{f.active=true;f.t=0;f.reduced=reducedMotion;f.events.clear();g.visible=true;};
 f.stop=()=>{f.active=false;g.visible=false;if(f.light)f.light.intensity=0;};
 // Returns the camera, look target, marble position (or null) and a 0..1 "mood" for lighting.
 f.tick=(dt,emit=()=>{})=>{
  if(!f.active)return null;
  f.t+=dt;const t=f.t,D=f.duration;
  const once=(name,at)=>{if(t>=at&&!f.events.has(name)){f.events.add(name);emit(name);}};
  let cam,look,marble=null,mood=ease(t/1.5);
  if(key==='tree'){
   once('catch',.35);
   f.arms.forEach(a=>{a.rotation.z=a.userData.k*(1-ease(t/.35))*1.2;});
   f.beams.forEach((b,i)=>b.material.opacity=.12*mood*(.7+.3*Math.sin(t*1.3+i)));
   f.light.intensity=2.2*mood;
   const floor=[end[0],8,end[2]];
   const k=f.reduced?1:ease((t-2.4)/4);
   cam=lerp3(add(add(end,out,72),up,26),add(add(add(end,out,150),up,70),side,30),k);
   look=lerp3(end,lerp3(end,floor,.92),k);
  }else if(key==='peak'){
   f.tex.offset.y-=dt*1.6;f.mist.forEach((m,i)=>{m.position.y+=Math.sin(t*2+i)*.05;});
   once('clink',.2);once('reveal',3);
   const behind=add(add(end,out,78),up,6),valley=add(add(add(end,out,230),up,70),side,120);
   const k=f.reduced?1:ease((t-2.6)/4.4);
   cam=lerp3(behind,valley,k);
   look=lerp3(end,add(add(end,out,900),up,-360),k);
  }else{
   const rise=f.reduced?1:ease(t/2.4),y=end[1]+(f.surfaceY-end[1]-1)*rise;
   marble=[end[0],y+(t>2.4?Math.sin(t*2.4)*.6:0),end[2]];
   f.bubbles.forEach((b,i)=>{const ph=(t*1.4+i/14)%1;b.visible=t<2.6;b.position.set(end[0]+Math.sin(i*7)*3,end[1]+ph*(marble[1]-end[1]),end[2]+Math.cos(i*5)*3);b.scale.setScalar(.6+ph*.8);});
   for(const at of [.4,1.0,1.6])once('click'+at,f.reduced?99:at);
   once('surface',f.reduced?0:2.4);
   f.ripples.forEach((r,i)=>{const a=t-(f.reduced?0:2.4)-i*.45;const s=a>0?6+a*26:0;r.scale.set(s,s,1);r.material.opacity=a>0?Math.max(0,.7-a*.16):0;});
   const k=f.reduced?1:ease((t-2.6)/3.6);
   const under=add(add(end,out,64),up,-14),above=add(add([end[0],f.surfaceY,end[2]],out,110),up,150);
   cam=lerp3(under,above,k);
   look=k>0?lerp3(marble,[end[0],f.surfaceY,end[2]],k):add(marble,up,24);
   mood=ease((t-2.4)/1.2);
  }
  return {cam,look,marble,mood,done:t>=(f.reduced?Math.min(D,4):D)};
 };
 return f;
}
