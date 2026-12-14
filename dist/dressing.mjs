// Set dressing toward the reference dioramas: warm lanterns along the tracks,
// a glowing brass cradle at each start, a lit crown at each biome's finish,
// a summit bell on the mountain, and light shafts and jellyfish on the reef.
// The larger world pieces (hollows, waterfalls, kelp, sea surface) live in diorama.mjs.
// Purely visual: no collision, nothing the marble touches.
import * as T from './vendor/three.module.min.js';
import {surface,spine,radius,bearing} from './terrain.mjs';
import {polar} from './campaign-data.mjs';
import {sample,add} from './trail.mjs';
import {halo} from './artkit.mjs';

const V=p=>new T.Vector3(...p);
function mesh(g,mat,p,s,parent){const n=new T.Mesh(g,mat);n.position.copy(V(p));if(s)n.scale.set(...s);parent.add(n);return n;}
const G={ball:new T.SphereGeometry(1,14,10),rod:new T.CylinderGeometry(1,1,1,8),cone:new T.ConeGeometry(1,1,10),box:new T.BoxGeometry(1,1,1),chip:new T.IcosahedronGeometry(1,0)};
function rod(a,b,r,mat,parent){const A=V(a),B=V(b),d=B.clone().sub(A),l=d.length();const n=mesh(G.rod,mat,A.clone().lerp(B,.5).toArray(),[r,l,r],parent);n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return n;}
const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.5,...o});
const lit=(c,e=1.2)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.4});
export function dressBiome(key,cfg,S,atmosphere,rng=Math.random){
 const root=new T.Group();root.name='dressing';S.add(root);
 const brass=std(0xd9a441,{metalness:.55,roughness:.32}),wood=std(0x7b4a2a,{roughness:.8});
 const warm=lit(key==='reef'?0x9ff6ff:0xffc261,key==='reef'?1.1:1.5);
 // Lanterns: a small glowing orb on a post beside the track, a few per level.
 const lanterns=new T.Group();root.add(lanterns);
 cfg.stages.forEach((s,i)=>{
  s.paths.forEach((p,j)=>{
   if(p.length<6||(i+j)%2)return;
   for(const f of [.3,.75]){
    const a=sample(p,f),b=sample(p,f+.01);let side=[b[2]-a[2],0,a[0]-b[0]];const l=Math.hypot(side[0],side[2])||1;
    // Always on the inner side of the track, so a lantern never stands between the camera and the marble.
    const [cx,cz]=spine(key,a[1]);if(side[0]*(cx-a[0])+side[2]*(cz-a[2])<0)side=side.map(v=>-v);
    const base=add(add(a,side,4.6/l),[0,-2,0]),top=add(base,[0,9,0]);
    rod(base,top,.5,key==='reef'?std(0xffdfaa):wood,lanterns);
    mesh(G.ball,warm,add(top,[0,1.6,0]),[2.1,2.1,2.1],lanterns);
    const hl=halo(key==='reef'?0x9ff6ff:0xffc25e,15,.7);hl.position.copy(V(add(top,[0,1.6,0])));lanterns.add(hl);
    if(key!=='reef')mesh(G.cone,brass,add(top,[0,4.2,0]),[2.3,1.8,2.3],lanterns);
   }
  });
 });
 // Start: a brass cradle with a glowing floor, like the references' golden start cup.
 const start=cfg.stages[0].start;
 const cradle=new T.Group();cradle.position.copy(V(add(start,[0,-2.6,0])));root.add(cradle);
 mesh(new T.TorusGeometry(5.2,.7,8,28),brass,[0,.4,0],null,cradle).rotation.x=Math.PI/2;
 mesh(new T.CylinderGeometry(4.8,5.4,.6,24),lit(0xffcf73,.9),[0,0,0],null,cradle);
 cradle.scale.setScalar(1.35);const ch=halo(0xffc75a,30,.7);ch.position.y=2;cradle.add(ch);
 for(let k=0;k<6;k++){const a=k/6*Math.PI*2;rod([Math.cos(a)*5.2,.4,Math.sin(a)*5.2],[Math.cos(a)*6.3,-2.2,Math.sin(a)*6.3],.35,brass,cradle);}
 // Finish crown at the top of the biome, with the one extra light of the dressing.
 const end=cfg.stages.at(-1).end;
 const crown=new T.Group();crown.position.copy(V(end));root.add(crown);
 const glowOrb=mesh(G.ball,lit(0xffd27a,2.2),[0,9,0],[2.4,2.4,2.4],crown);
 const light=new T.PointLight(0xffc26a,2.2,180,1.4);light.position.set(0,10,0);crown.add(light);
 const crownHalo=halo(0xffcf72,60,.8);crownHalo.position.set(0,9,0);crown.add(crownHalo);
 if(key==='tree'){
  // A brass lantern-cage nested in the crown of the tree.
  for(let k=0;k<6;k++){const a=k/6*Math.PI*2;const arc=mesh(new T.TorusGeometry(5,.32,6,16,Math.PI),brass,[0,9,0],null,crown);arc.rotation.y=a;}
  mesh(new T.CylinderGeometry(5.4,6,1,20),brass,[0,4,0],null,crown);mesh(G.cone,brass,[0,15,0],[2.6,2.4,2.6],crown);
 }else if(key==='peak'){
  // Brass lantern plus the summit bell on a timber frame.
  for(const k of [-1,1])rod([k*9,-2,0],[k*9,20,0],.7,wood,crown);rod([-10,20,0],[10,20,0],.8,wood,crown);
  const bell=new T.Group();bell.position.set(0,19.4,0);crown.add(bell);
  mesh(new T.CylinderGeometry(1.4,4.2,5.6,20,1,true),std(0xc98b2c,{metalness:.7,roughness:.25,side:T.DoubleSide}),[0,-3,0],null,bell);
  mesh(G.ball,std(0x8a5b1e,{metalness:.6}),[0,-5.6,0],[.8,.8,.8],bell);
  atmosphere.push({i:9,update(t){bell.rotation.z=.12*Math.sin(t*1.7);}});
  for(let k=0;k<4;k++){const a=k/4*Math.PI*2;rod([Math.cos(a)*3.2,5,Math.sin(a)*3.2],[Math.cos(a)*2,13,Math.sin(a)*2],.3,brass,crown);}
 }else{
  // A ring of reef stone stands over the finish, open to the sky.
  const ring=new T.Group();ring.position.set(0,16,0);crown.add(ring);
  const yaw=bearing(key,end);ring.rotation.y=yaw;
  const stone=std(0x9ed7cf,{roughness:.55,transparent:true,opacity:.92});
  for(let k=0;k<14;k++){const a=k/14*Math.PI*2;if(k===10||k===11)continue;const n=mesh(G.box,stone,[Math.cos(a)*17,Math.sin(a)*17,0],[6.4,3.4,4],ring);n.rotation.z=a+Math.PI/2;}
  atmosphere.push({i:9,update(t){ring.children.forEach((n,k)=>n.material.emissive?.setHSL(.47,.6,.05+.04*Math.sin(t*2+k)));}});
 }
 atmosphere.push({i:9,update(t){glowOrb.scale.setScalar(2.4+.18*Math.sin(t*2.3));light.intensity=2+.4*Math.sin(t*2.3);}});

 // Pick an angle around the spine at height band i that stays clear of the tracks.
 const clearAngle=(i,seed)=>{
  let best=0,score=-1;
  for(let n=0;n<36;n++){const a=(seed+n*10)*Math.PI/180;
   const c=Math.min(...cfg.stages[i].paths.flat().map(p=>{const d=bearing(key,p)-a;return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));}));
   if(c>score){score=c;best=a;}}
  return best;
 };
 if(key==='reef'){
  const [cx,cz]=spine(key,end[1]);
  const top=end[1]+12;
  // Light shafts slanting down from the surface.
  const shaft=new T.MeshBasicMaterial({color:0xbffcff,transparent:true,opacity:.07,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const shafts=[];for(let k=0;k<9;k++){const a=k*40+rng()*20,r=radius(key,top-400)+60+rng()*120,p=polar(a,r,top-380);
   const m=mesh(new T.CylinderGeometry(10,42,760,12,1,true),shaft,[p[0]+cx,p[1],p[2]+cz],null,root);m.rotation.z=.16;m.rotation.y=a;shafts.push(m);}
  atmosphere.push({i:-1,update(t){shafts.forEach((m,k)=>m.material.opacity=.05+.025*Math.sin(t*.7+k));}});
  // Jellyfish drifting beside the climb.
  const bell=new T.MeshStandardMaterial({color:0xd8c6ff,emissive:0x7a5cff,emissiveIntensity:.35,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide});
  for(let k=0;k<7;k++){
   const i=2+k,a=clearAngle(i,k*71),base=add(surface(key,a,cfg.stages[i].low+80),[Math.sin(a)*70,0,Math.cos(a)*70]);
   const jelly=new T.Group();jelly.position.copy(V(base));root.add(jelly);
   mesh(new T.SphereGeometry(7,16,10,0,Math.PI*2,0,Math.PI/2),bell,[0,0,0],null,jelly);
   const jh=halo(0xb9a2ff,34,.6);jh.position.y=2;jelly.add(jh);
   for(let n=0;n<6;n++){const b=n/6*Math.PI*2;rod([Math.cos(b)*4,0,Math.sin(b)*4],[Math.cos(b)*3,-16-n%3*4,Math.sin(b)*3],.18,bell,jelly);}
   atmosphere.push({i,update(t){jelly.position.y=base[1]+6*Math.sin(t*.8+k);jelly.scale.y=1+.12*Math.sin(t*2.4+k);}});
  }
 }
 return root;
}
const STEPS=s=>s.high-s.low;
