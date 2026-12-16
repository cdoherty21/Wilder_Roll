import {currents} from './currents.mjs';
import {chamber} from './gallery-scene.mjs';
import {dropScene} from './drop-scene.mjs';
import {massif,surface,radius,ground,shapeStage,spine,bearing,bend} from './terrain.mjs';
import {jawGap,carrier,wheelFrame,leapPath,leapStart} from './drive.mjs';
import {secretPlaces} from './secrets.mjs';
import {MARBLES} from './marbles.mjs';
import * as T from './vendor/three.module.min.js';
import {campaigns,polar,BASE,STEP} from './campaign-data.mjs';
import {sample,add,pointAt,mix} from './trail.mjs';
import {showcaseType} from './showcase.mjs';
import {buildShowcase,updateShowcase} from './showcase-scene.mjs';
import {dressBiome} from './dressing.mjs';
import {buildLiving} from './living.mjs';
import {buildWorld,PLINTH} from './diorama.mjs';
import {tex,halo,channelGeometry,framesAlong,instanced} from './artkit.mjs';
const V=p=>new T.Vector3(...p);
const shape={ico:new T.IcosahedronGeometry(1,1),chip:new T.IcosahedronGeometry(1,0),ball:new T.SphereGeometry(1,21,15),disc:new T.CylinderGeometry(1,1,1,32),cone:new T.ConeGeometry(1,1,7),box:new T.BoxGeometry(1,1,1)};
const m=(c,r=.75,met=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:met,flatShading:r>.53});
const glow=(c,e=.7)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.35});
const sheer=(c,a)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:a,depthWrite:false});
const kits={
 tree:{bark:[0x693522,0x965237,0xb36b42,0x85523d], foliage:[0x315b38,0x527343,0x768447,0x929654], stone:[0x575e47,0x6a764c,0x434e39], rail:0xe6bd72,trim:0x996338,plant:0x7eac5c,ground:0x657848,deep:0x322d21,gem:0xffc65f},
 peak:{bark:[0x61788e,0x465974,0x718b9c,0x596f88], foliage:[0x80a5b7,0x4d7580,0xc2e8f7,0xd9f6ff],stone:[0x6b8297,0x576680,0x8aabc2],rail:0xc2edf8,trim:0x689bb4,plant:0x99d2ec,ground:0xc9e6f1,deep:0x445a78,gem:0xffa66b},
 reef:{bark:[0x1f5965,0x327184,0x426f84,0x36708a], foliage:[0x52a893,0xd9739f,0xf2a47e,0x986cb5], stone:[0x3244a6,0x009d99,0x6937bf],rail:0xf6bada,trim:0x9675ac,plant:0x76d9b4,ground:0x4f9294,deep:0x194860,gem:0xffe0a2}
};
function obj(g,mat,p,w){const n=new T.Mesh(g,mat);n.position.copy(V(p));w.add(n);return n;}
function sc(kind,p,s,mat,w){let n=obj(shape[kind],mat,p,w);n.scale.set(...s);return n;}
function group(p,w){const o=new T.Group();o.position.copy(V(p));w.add(o);return o;}
function tube(points,r,mat,w,steps=20){const a=new T.CatmullRomCurve3(points.map(V));return obj(new T.TubeGeometry(a,steps,r,6,false),mat,[0,0,0],w);}
function rod(a,b,r1,r2,mat,w,sides=8){const A=V(a),B=V(b),d=B.clone().sub(A);const n=obj(new T.CylinderGeometry(r2,r1,d.length(),sides),mat,A.lerp(B,.5).toArray(),w);n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return n;}
function torus(p,r,t,mat,w,flat=false){const n=obj(new T.TorusGeometry(r,t,7,32),mat,p,w);if(flat)n.rotation.x=Math.PI/2;return n;}
function batch(g){
 const map=new Map();
 for(const o of g.children){if(o.isMesh&&!o.material.transparent&&!o.userData.dynamic){(map.get(o.material)||map.set(o.material,[]).get(o.material)).push(o);}}
 for(const [m,arr] of map){
  if(arr.length<4)continue;const pp=[],nn=[],uu=[],withUV=arr.every(o=>o.geometry.attributes.uv);
  for(const o of arr){o.updateMatrix();const a=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();a.applyMatrix4(o.matrix);const p=a.attributes.position.array,n=a.attributes.normal.array;for(let j=0;j<p.length;j++){pp.push(p[j]);nn.push(n[j]);}if(withUV){const u=a.attributes.uv.array;for(let j=0;j<u.length;j++)uu.push(u[j]);}a.dispose();g.remove(o);}
  const b=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pp,3)).setAttribute('normal',new T.Float32BufferAttribute(nn,3));if(withUV)b.setAttribute('uv',new T.Float32BufferAttribute(uu,2));b.computeBoundingSphere();g.add(new T.Mesh(b,m));
 }
}
export function buildBiome(key){
 const cfg=campaigns[key], K=kits[key], S=new T.Group(), stages=[], atmosphere=[], stageRoutes=new Map();
 let seed={tree:406,peak:821,reef:813}[key];const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rng()*a.length)], colors=ks=>ks.map(c=>m(c));
 const B=colors(K.bark), F=colors(K.foliage), rocks=colors(K.stone), rail=m(K.rail,.34,.12), trims=m(K.trim), green=m(K.plant), soil=m(K.ground), deep=m(K.deep), gold=glow(K.gem), pale=sheer(cfg.accent,.31), snow=sheer(0xdffbff,.55), win=glow(0xc1ffac,1.25);
 if(key==='tree'){const bk=tex.bark();for(const b of B){b.flatShading=false;if(bk){b.map=bk.clone();b.map.needsUpdate=true;b.map.repeat.set(3,2);b.color.multiplyScalar(1.35);}b.needsUpdate=true;}}
 const cream=new T.MeshStandardMaterial({color:key==='reef'?0xffdf89:0xf4e4c4,roughness:.42,metalness:.02,emissive:0x3a2608,emissiveIntensity:.18});
 const brassM=new T.MeshStandardMaterial({color:0xd9a548,metalness:.78,roughness:.3});
 const marbleM=new T.MeshStandardMaterial({color:0xffc84e,emissive:0xff9a1e,emissiveIntensity:.85,metalness:.35,roughness:.22});
 const shortGold=new T.MeshStandardMaterial({color:0xffc24a,emissive:0xff9a1e,emissiveIntensity:.9,metalness:.6,roughness:.25});
 const shortGlow=new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.7,depthWrite:false});
 const ghostM=new T.MeshStandardMaterial({color:0xd8f2ff,emissive:0x9fd8ff,emissiveIntensity:.6,transparent:true,opacity:.38,depthWrite:false,roughness:.2});
 const turf=new T.Group();S.add(turf);
 if(key!=='tree'){
  const body=massif(key);S.add(body);
  const detail=key==='peak'?tex.granite():tex.porous();
  if(detail){body.material.map=detail.clone();body.material.map.needsUpdate=true;body.material.map.repeat.set(1,1);body.material.color.setScalar(key==='peak'?1.15:1.08);body.material.needsUpdate=true;}
  for(let i=0;i<0;i++){
   const a=i*137.5,p=polar(a,radius(key,0)+645+rng()*600,-18);
   rock(p,26+rng()*65,pick(rocks),turf,.63);
   if(key==='reef')coral(p,turf,38,45+rng()*50,pick(F),i);
  }
  if(false){
   // (The far seabed now ends at the diorama base.)
   const fans=[0xee696d,0xcb5d93,0xff954d,0x9573cb].map(c=>m(c));
   for(let j=0;j<19;j++){
    const a=j*137.51,r=1470+rng()*160,h=135+rng()*295;
    const p=polar(a,r,-18),mat=fans[j%4];
    rock(p,105,pick(rocks),turf,.94);
    const branch=(base,angle,len,w,depth)=>{
     const tip=add(base,polar(a+90,Math.sin(angle)*len,Math.cos(angle)*len));
     rod(base,tip,w,w*.74,mat,turf,7);
     rock(tip,w*.77,depth?mat:F[3],turf);
     if(depth)for(const k of [-1,1])branch(tip,angle*.61+k*(.33+rng()*.47),len*.79,w*.66,depth-1);
    };
    branch(p,0,h*.36,24,4);
   }
  }
 }else{
 // Interlocking buttresses penetrate the floor and continue into the first level.
 const baseR=68;
 rod([0,-16,0],[0,54,0],baseR*1.32,baseR*.76,B[1],turf,19);
 for(let j=0;j<18;j++){
  const a=j*20+rng()*8,reach=baseR+115+rng()*115;
  const corridor=cfg.stages[0].paths[0].some(p=>Math.cos(a*Math.PI/180-bearing(key,p))>.78);
  const foot=polar(a,corridor?baseR+26:reach,-7),elbow=polar(a+12,baseR+25,10+rng()*11);
   const root=polar(a-8,35,64+rng()*48);
   if(corridor)continue;
   rod(root,elbow,22,14,pick(B),turf);
   rod(elbow,foot,15,1,pick(B),turf);
   tube([root,add(elbow,[0,11,0]),foot],3,soil,turf);
 }
 for(let j=0;j<215;j++){
  const a=j*137.51,r=205+rng()*670,p=polar(a,r,-5-Math.max(0,r-240)*.052);
  const h=12+rng()*31;
  if(r>PLINTH.tree-20)continue;
  if(r<600&&cfg.stages[0].paths.flat().some(q=>Math.cos(a*Math.PI/180-bearing(key,q))>.91))continue;
  rock(p,h,pick(rocks),turf,.79);
  if(j%3===0||r<330)continue;
  {
   rod(p,add(p,[0,h*2.4,0]),4,2,B[0],turf);
   for(let k=0;k<3;k++)sc('cone',add(p,[0,h*(1.1+k*.65),0]),[h*(.78-k*.15),h*1.6,h*(.78-k*.15)],F[k],turf);
  }
 }
 }
 batch(turf);
 function rock(p,r,mat,g,stretch=1){const n=sc('ico',p,[r,r*stretch,r*(.66+rng()*.34)],mat,g);n.rotation.set(rng()*.8,rng()*6.28,rng()*.6);return n;}
 function frond(p,g,a,r,h,mat){
  const q=add(p,polar(a,r,h));
  tube([p,add(p,polar(a,r*.48,h*.84)),q],.65,mat,g,9);
  for(let n=0;n<5;n++){const b=add(p,polar(a,r*n*.21,h*Math.sin(n/6*1.4)));const leaf=rock(b,2.5+n*.16,mat,g,.38);leaf.rotation.y=a*Math.PI/180+(n%2?1:-1)*.7;}
 }
 function shelf(p,g,r=10,kind='ico'){const n=sc(kind,p,[r,2.5+r*.19,r*.66],pick(rocks),g);n.rotation.y=rng()*6.28;}
 function coral(p,g,r,h,mat,j){
  const mid=add(p,[Math.sin(j)*r*.3,h*.52,Math.cos(j)*r*.33]),top=add(p,[Math.cos(j*.7)*r*.45,h,Math.sin(j*3)*r*.4]);
  rod(p,mid,r*.14,r*.11,mat,g,6);rod(mid,top,r*.11,r*.08,mat,g,6);
  for(let q=0;q<5;q++){const t=.27+q*.13,A=sample([p,mid,top],t),end=add(A,polar(j*50+q*138,r*(.4+rng()*.42),h*.2));rod(A,end,r*.082,r*.035,mat,g,6);rock(end,r*.05,mat,g,1.25);}
 }
 const surf=key==='reef'?sheer(0xa3ffee,.18):null;
 for(let i=0;i<10;i++){
  const s=cfg.stages[i],lo=s.low,hi=s.high,env=new T.Group();S.add(env);stages.push(env);
  if(key==='tree'&&i===3){
   // The two live sides of the knot meet again above the suspended crossing.
   for(const sign of [-1,1]){
    const rib=(d,off)=>Array.from({length:33},(_,j)=>{
     const t=j/32,w=Math.sin(Math.PI*t)**.72;
     const a=.58+(sign<0?Math.PI:0);
     return add(polar(a*180/Math.PI,6+20*w,lo-3+t*(hi-lo+6)),[d*Math.cos(a)+off*Math.sin(a),0,-d*Math.sin(a)+off*Math.cos(a)]);
    });
    tube(rib(0,0),10.7,B[1],env,44);
    for(let j=0;j<12;j++)tube(rib(10*Math.cos(j*Math.PI/6),10*Math.sin(j*Math.PI/6)),1.65,B[j%4],env,34);
   }
   for(const y of [lo,hi])rock([0,y,0],25,B[1],env,.86);
   batch(env);shapeStage(env,key);continue;
  }
  if(key==='tree'){
   const r0=31-i*1.68,r1=31-(i+1)*1.68;
   rod([0,lo-2,-2],[0,hi+1,-2],r0,r1,B[1],env,16);
   for(let j=0;j<16;j++){
    const a=j*22.5,aar=a+(j%3-1)*3;
    const path=[polar(a,r0-1,lo),polar(aar,r0-1.8,lo+22),polar(a-2,r1+1,hi)];
    tube(path,1.15+(j%3)*.46,B[j%4],env,12);
   }
   for(let j=0;j<5;j++){
    const a=[s.start,s.end].map(p=>Math.atan2(p[0],p[2])*180/Math.PI)[j%2]+64+j*51;
    const y=lo+13+rng()*88,r=33+rng()*17+(i<2?13:0),tip=polar(a,r,y+(i<2?-7:8));
    const origin=polar(a,r1-2,y-5);
    rod(origin,polar(a,r*.73,y+2),4.7,2.8,B[j%4],env);rod(polar(a,r*.73,y+2),tip,2.8,.55,B[(j+1)%4],env);
    if(i>=3||j%3===0){for(let n=0;n<(i>6?5:3);n++)rock(add(tip,[(rng()-.5)*12,rng()*7,(rng()-.5)*13]),5+rng()*7,pick(F),env,.48);}
    if(i<5)frond(add(tip,[0,2,0]),env,a+87,10,9,pick(F));
   }
   if(i===0){for(let j=0;j<9;j++){const a=j*40,mid=polar(a,50,20+rng()*7),tip=polar(a,81-rng()*12,4);rod(polar(a,21,lo+18),mid,8,5,pick(B),env);rod(mid,tip,5,.5,pick(B),env);}}
   for(let j=0;j<13;j++){
    const a=rng()*360,y=lo+4+rng()*98,p=polar(a,r0+rng()*6,y),cap=add(p,[0,2.5,0]);
    if((i+j)%3===0){rod(p,cap,1,.8,B[2],env);sc('ball',cap,[3.8,1.5,3.6],(j%2)?green:trims,env);}
    else frond(p,env,a,6+rng()*3,3+rng()*3,pick(F));
   }
   if(i===9){for(let j=0;j<17;j++)rock(polar(j*137.5,rng()*33,hi-9+rng()*9),4+rng()*11,pick(F),env,.56);}
  }
  if(key==='peak'){
   // Rock spurs follow the same folded surface as the continuous mountain.
   for(let j=0;j<52;j++){
    const a=j*2.4+i*.41,y=lo+rng()*STEP,p=surface(key,a,y);
    const size=10+rng()*Math.min(52,radius(key,y)*.075);
    const dark=pick(rocks);
    rock(p,size,dark,env,1.48);
    if(y>800)rock(add(p,[0,size*.99,0]),size*.85,F[3],env,.62);
    if(i<4){
     for(let k=0;k<4;k++){
      const base=surface(key,a+k*.022,y+k*3);
      const h=22+rng()*44;
      rod(base,add(base,[0,h,0]),2.6,1.4,B[2],env);
      for(let tier=0;tier<3;tier++)sc('cone',add(base,[0,h*(.47+tier*.25),0]),[h*(.32-.06*tier),h*.62,h*(.32-.06*tier)],F[tier%2],env);
     }
    }
   }
   if(i>=2&&i<=5){
    const pts=Array.from({length:17},(_,j)=>{
     const y=lo+STEP*j/16,a=3.4+.12*Math.sin(y*.006);
     return add(surface(key,a,y),polar(a*180/Math.PI,8,0));
    });
    tube(pts,11,sheer(0x7cddff,.79),env,32);
    tube(pts.map(p=>add(p,[4,0,-8])),2,snow,env,32);
   }
   if(i===9){
    const [x,z]=spine(key,1576);
    rod([x,1572,z],[x,1604,z],1.6,1.2,trims,env);
    sc('chip',[x+10,1598,z],[13,7,1],gold,env);
   }
  }
  if(key==='reef'){
   const hues=[0xff164e,0xff611c,0xf415bd,0xffbf10,0x893afa,0x00edc3].map(c=>m(c));
   const lip=m(0xffdfaa);
   for(let j=0;j<46;j++){
    const a=j*2.4+i*.72,y=lo+rng()*136,p=surface(key,a,y);
    const dye=pick(hues),size=15+rng()*20;
    rock(p,size*1.15,pick(rocks),env,.75);
    if(j%4===0){
     // Horizontal table corals with pale growing edges.
     for(let k=0;k<4;k++){
      const q=add(p,polar(j*77+k*130,size*.65,9+k*7));
      sc('disc',q,[size,3,size*.85],lip,env);
      sc('disc',add(q,[0,1,0]),[size*.95,3.6,size*.81],dye,env);
     }
    }else if(j%4===1){
     for(let k=0;k<6;k++){
      const q=add(p,polar(k*60,14,0)),top=add(q,[0,22+rng()*26,0]);
      rod(q,top,5,7,dye,env);torus(top,6,1.4,lip,env,true);
      sc('disc',add(top,[0,.18,0]),[5,.45,5],deep,env);
     }
    }else{
     const h=45+rng()*46;
     for(const k of [-1,0,1]){
      const fork=add(p,polar(a*57+k*65,21,h*.36));
      rod(p,fork,7,4,dye,env);
      coral(fork,env,30,h*.69,dye,j+k);
     }
    }
   }
   const shoal=group([0,0,0],env);
   for(let j=0;j<9;j++){
    const fish=group([(rng()-.5)*67,rng()*26,rng()*16],shoal);
    sc('ball',[0,0,0],[5,2.5,1.4],hues[j%2],fish);
    sc('chip',[-5,0,0],[2,2.6,.55],lip,fish);
    sc('ball',[3,1,.9],[.48,.48,.48],deep,fish);
   }
   atmosphere.push({i,update(t){
    const a=t*.13+i*2.4,y=lo+55+9*Math.sin(t*.83);
    shoal.position.set(...bend(key,[Math.sin(a)*44,y,Math.cos(a)*44]));shoal.rotation.y=a;
   }});
   if(i===9){
    const [x,z]=spine(key,hi);
    void x;void z;void surf;
   }
  }
  if(key==='tree'){
   // Paired boughs fan out between successive turns of the tracks.
   for(let k=0;k<2;k++){
    const reach=72+i*3;const rise=i===9?(k?78:58):k?0:-37;
    // Aim the fork into a gap in the course, including the elevated sightline.
    let a=0,best=-Infinity;
    for(let n=0;n<36;n++){
     const candidate=i*133+k*179+n*10;
     const angle=(candidate+14)*Math.PI/180;
     const clearance=Math.min(...s.paths.flat().map(p=>{
      const delta=bearing(key,p)-angle;
      return Math.hypot(125*Math.atan2(Math.sin(delta),Math.cos(delta)),1.7*(p[1]-lo-100-rise));
     }));
     const score=clearance-12*(1-Math.cos(n*Math.PI/18));
     if(score>best){a=candidate;best=score;}
    }
    const fork=polar(a,43,lo+47+rise*.65),tip=polar(a+14,reach,lo+89+rise);
    rod(polar(a,9,lo+16),fork,9,6,B[0],env);
    rod(fork,tip,6,2,B[1],env);
    for(const sign of [-1,1]){
     const end=polar(a+14+sign*13,reach+11,lo+100+rise+rng()*14);
     rod(tip,end,3.5,.7,B[2],env);
     for(let k=0;k<6;k++)rock(add(end,[(rng()-.5)*23,rng()*14,(rng()-.5)*23]),9+rng()*10,pick(F),env,.48);
    }
   }
  }
  batch(env);
  if(key==='tree')shapeStage(env,key);


 }
 buildWorld(key,cfg,S,atmosphere,rng);
 dressBiome(key,cfg,S,atmosphere,rng);
 const living=buildLiving(key,cfg,S);
 for(const part of S.children)part.userData.terrain=true;
 const overview=new T.Group();S.add(overview);
 const mins=cfg.stages.map(s=>s.start);
 const outlines=cfg.stages.map(s=>{
  const layer=group([0,0,0],S);
  s.paths.forEach((p,i)=>{
   const n=p.length>10?110:40;layer.add(new T.Mesh(channelGeometry(Array.from({length:n+1},(_,k)=>sample(p,k/n)),{seg:6}),cream));
   if(!s.gates[i])return;
   const start=p.at(-1),end=s.exits[i];
   if(s.gates[i].bore&&key==='tree')tube(s.gates[i].bore.curve.getPoints(30).map(p=>p.toArray()),1.2,rail,layer);
   else rod(start,end,.95,.95,trims,layer);
   sc('disc',start,[4,3,4],gold,layer);
   torus(end,3.6,.7,green,layer,true);
  });
  batch(layer);return layer;
 });
 const pins=mins.map(p=>sc('ball',p,[2.8,2.8,2.8],gold,overview));
 // The journey on the map: cleared sections glow gold, the chosen level pulses
 // and unexplored sections sit under soft mist.
 const goldTrack=new T.MeshStandardMaterial({color:0xffd27a,emissive:0xd9a441,emissiveIntensity:.9,roughness:.35,metalness:.3});
 const mistTrack=new T.MeshStandardMaterial({color:0x9fb2b0,roughness:.9,transparent:true,opacity:.42});
 const mists=cfg.stages.map(st=>{
  const g=group([0,0,0],overview),y=(st.low+st.high)/2,[x,z]=spine(key,y);
  for(let n=0;n<5;n++){const puff=halo(0xe8f2f0,230+n*25,.16);puff.position.set(x+Math.sin(n*2.4)*70,y-30+n*16,z+Math.cos(n*2.4)*70);g.add(puff);}
  return g;
 });
 let chosen=0;
 function progress(done,current){
  chosen=current;living.setProgress(done);
  outlines.forEach((layer,i)=>{
   const mat=done(i)?goldTrack:i===current?cream:mistTrack;
   layer.traverse(o=>{if(o.isMesh&&(o.material===cream||o.material===goldTrack||o.material===mistTrack))o.material=mat;});
   mists[i].visible=!done(i)&&i!==current;
   pins[i].material=done(i)?gold:i===current?win:rail;
  });
 }
 sc('ball',cfg.stages.at(-1).end,[3.8,3.8,3.8],win,overview);
 // The active track: a cream channel with brass collars; on the redwood, a plank deck and rope railings.
 const collarGeo=new T.TorusGeometry(2.98,.36,6,16,2.4).rotateZ(-Math.PI/2-1.2),boxGeo=new T.BoxGeometry(1,1,1),postGeo=new T.CylinderGeometry(.32,.38,1,6);
 const plankM=new T.MeshStandardMaterial({color:0xb98552,roughness:.8,map:tex.planks()||null}),ropeM=new T.MeshStandardMaterial({color:0xcfb07a,roughness:.95});
 function path(p,layer,part,stage){
  const count=p.length>10?170:48,pts=Array.from({length:count+1},(_,k)=>sample(p,k/count));
  layer.add(new T.Mesh(channelGeometry(pts),cream));
  const F=framesAlong(pts),collars=[],planks=[],posts=[],ropes=[[],[],[],[]];
  F.forEach(({p:c,t,s:sd,u},j)=>{
   const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(sd,u,t.clone().negate()));
   if(j%7===3)collars.push({p:c.toArray(),q});
   if(key!=='tree')return;
   if(j%2===0)planks.push({p:c.clone().addScaledVector(u,-3.05).toArray(),s:[8.2,.7,1.7],q});
   if(stage.id==='tree-4'&&((part===3&&c.distanceTo(F.at(-1).p)<14)||(part===4&&c.distanceTo(F[0].p)<14)))return;
   if(j%8===0)for(const k of [-1,1])posts.push({p:c.clone().addScaledVector(sd,k*3.9).addScaledVector(u,.3).toArray(),s:[1,6.4,1],q});
   if(j%2===0)[-1,1].forEach((k,m)=>{ropes[m*2].push(c.clone().addScaledVector(sd,k*3.9).addScaledVector(u,3.3));ropes[m*2+1].push(c.clone().addScaledVector(sd,k*3.9).addScaledVector(u,1.4));});
  });
  instanced(collarGeo,brassM,collars,layer,'collars');
  if(key==='tree'){
   instanced(boxGeo,plankM,planks,layer,'deck');instanced(postGeo,plankM,posts,layer,'posts');
   for(const r of ropes)if(r.length>2){const c=new T.CatmullRomCurve3(r);layer.add(new T.Mesh(new T.TubeGeometry(c,r.length*2,.22,5,false),ropeM));}
  }
 }
 function makeGate(g,i,s,layer){
  const at=s.paths[i].at(-1),pivot=group(add(at,[0,-1.8,0]),layer),to=s.exits[i];
  if(g.bore){
   if(key!=='tree')for(const end of [at,to]){
    const port=group(end,layer);port.rotation.y=bearing(key,end);
    for(let n=0;n<3;n++)torus([0,0,-n*2],8+n,.54,n===1?gold:rail,port);
    for(let n=0;n<12;n++){
     const a=n*Math.PI/6;
     sc(key==='peak'?'cone':key==='reef'?'ball':'chip',[10*Math.cos(a),10*Math.sin(a),-3],[1.2,2.4,1.4],n%2?trims:rail,port).rotation.z=a-1.57;
    }
   }
   const gallery=chamber(g.bore,layer);gallery(null);return {gallery};
  }
  const jaws=[];
  const yaw=bearing(key,at);
  // Brass lips at the receiving end make alignment readable from the side.
  const dock=group(add(to,[0,-2,0]),layer);
  dock.rotation.y=yaw;
  for(const k of [-1,1]){
   sc('box',[k*3.2,.45,0],[.44,1.25,3],rail,dock);
   sc('ball',[k*3.2,1.6,0],[.72,.72,.72],gold,dock);
  }
  if(g.drive!=='catch')sc('box',[0,-.5,0],[3.25,.48,3],trims,dock);
  const type=g.kind;
  if(['fern','kelp','leaf'].includes(type)){for(let j=0;j<9;j++){const t=j%2?1:-1;const a=sc('chip',[-4+j,0,1.7*t],[3.5,.65,1.3],green,pivot);a.rotation.y=t*.6;}rod([-5,0,0],[5,0,0],.69,.45,trims,pivot);}
  else if(['mushroom','pod','sap','anemone','clam','jelly'].includes(type)){
   const dye=type==='mushroom'?m(0xf27955):type==='clam'||type==='jelly'||type==='anemone'?m(0xf09ec8):green;
   sc('ball',[0,0,0],[4.5,1.2,3.45],dye,pivot);
   if(type==='clam'){const top=group([0,1,-2],pivot);sc('ball',[0,0,1.47],[4.5,.8,3.1],dye,top);pivot.userData.clam=top;}
   for(let j=0;j<7;j++)sc('ball',polar(j*51,3.6,.5),[.42,.42,.42],gold,pivot);
   if(type==='jelly')for(let j=0;j<6;j++)tube([polar(j*60,2.8,0),polar(j*60,2.5,-2),polar(j*60,1.5,-4)],.22,pale,pivot,9);
  }else if(['bubble','wind','melt','ray'].includes(type)){
   if(type==='ray'){for(let k of [-1,1]){const n=sc('chip',[k*2.5,0,0],[4.2,.65,2.6],green,pivot);n.rotation.z=k*.24;}}
   else if(type==='bubble')sc('ball',[0,1.5,0],[3.3,3.3,3.3],sheer(0xb8ffff,.36),pivot);
   else for(let j=0;j<3;j++)torus([0,-1-j*1.25,0],3.25-j*.51,.22,pale,pivot,true);
   torus([0,0,0],3.3,.37,rail,pivot,true);
  }else if(type==='bird'||type==='cone'||type==='vane'){
   rod([-4,0,0],[4,0,0],.58,.58,trims,pivot);
   sc('chip',[-3.2,1,0],[2.4,2,1.58],type==='bird'?m(0xe27843):green,pivot);sc('cone',[-1.6,1.6,0],[.6,1.9,.6],gold,pivot).rotation.z=-1.57;
  }else{
   sc('chip',[0,0,0],[4.6,1.2,3.8],type==='rocker'?trims:green,pivot);
   if(type==='snow')for(let j=0;j<5;j++)sc('cone',[-3+j*1.5,3.5,0],[.7,3.9,.75],rail,pivot).rotation.x=Math.PI;
  }
  const rotor=group(add(at,[0,-4,0]),layer);
  const axle=group([0,0,0],rotor);
  rotor.rotation.y=yaw;
  const wheel=g.drive==='wheel'?wheelFrame(g):null;
  if(wheel){
   rotor.position.copy(V(add(add(at,g.delta,.25),[0,-2,0])));
   rotor.rotation.y=wheel.yaw;
   axle.position.z=3;
  }
  const size=wheel?.radius||3.6;
  const buckets=[];
  if(g.drive==='pump'){
   for(let k=0;k<4;k++){
    const tray=group(at,layer);
    sc('disc',[0,0,0],[3.4,.85,3.4],trims,tray);
    torus([0,.5,0],3.2,.42,rail,tray,true);buckets.push(tray);
   }
  }
  if(wheel){
   torus([0,0,-3],size*.72,.6,trims,axle);
   torus([0,.6,0],3.6,.6,rail,pivot,true);
  }
  const {lobes,twist,cut}=g.cam;
  if(wheel||cut%3===0)torus([0,0,-3],size,.42,rail,axle);
  for(let n=0;n<lobes;n++){
   const a=n*Math.PI*2/lobes,b=a+twist;
   const tip=[size*Math.cos(a),size*Math.sin(a),-3];
   const elbow=[size*.54*Math.cos(b),size*.54*Math.sin(b),-3+twist*1.7];
   rod([0,0,-3],elbow,.4,.27,trims,axle);
   rod(elbow,tip,.28,.18,rail,axle);
   const fin=sc(key==='peak'?'cone':key==='reef'?'ball':'chip',elbow,
    [size*(key==='reef'?.22:.14),size*.39,.48],n===0?gold:key==='tree'?green:pale,axle);
   fin.rotation.set(twist*.38,0,b-1.57-twist*.55);
  }
  sc('ball',[0,0,-3],[1.4,1.4,1.4],gold,axle);
  const catcher=group(add(to,[0,-2,0]),layer);
  catcher.rotation.y=yaw;
  const cords=[];
  if(g.drive==='catch'){
   for(const k of [-1,1]){
    const leaf=group([k*3,0,0],catcher);
    const along=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const normal=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
    const start=V(at).addScaledVector(along,k*5.3).addScaledVector(normal,-3);
    start.y-=4;
    const line=rod([0,0,0],[0,1,0],.14,.14,rail,layer);
    const runner=sc('disc',start.toArray(),[.46,1.5,.46],gold,layer);
    const up=new T.Vector3(0,1,0),dir=new T.Vector3();
    cords.push(open=>{
     dir.set(k*(3+2.3*Math.cos(leaf.rotation.z)),k*2.3*Math.sin(leaf.rotation.z),-3)
       .applyQuaternion(catcher.quaternion).add(catcher.position).sub(start);
     line.position.copy(start).addScaledVector(dir,.5);
     runner.position.copy(start).addScaledVector(dir,.12+.76*open);
     line.scale.y=dir.length();
     line.quaternion.setFromUnitVectors(up,dir.normalize());
     runner.quaternion.copy(line.quaternion);
    });
    // A linked pair of scoops. The knuckles, ribs and counterweights move
    // with the same hinge as the surface supporting the ball.
    rod([0,0,-4],[0,0,4],.65,.65,trims,leaf);
    torus([0,0,4],1.32,.26,gold,leaf);
    sc('ball',[k*2.3,0,0],[1.1,1.1,1.2],gold,leaf);
    rod([0,0,0],[k*2.3,0,0],.44,.44,trims,leaf);
    for(let n=-2;n<=2;n++){
     const z=n*1.25;
     const slat=sc(key==='tree'?'chip':key==='peak'?'box':'ball',[-k*1.55,.09*n*n,z],
       [1.67,.43,key==='peak'?.59:.87],n%2?rail:cream,leaf);
     slat.rotation.x=.13*n;
    }
    rod([-k*2.9,0,-3],[-k*2.9,0,3],.32,.32,gold,leaf);
   }
  }
  if(['tap','catch'].includes(g.drive)){
   const frame=group(add(at,[0,4,0]),layer);frame.rotation.y=yaw;
   for(const k of [-1,1]){
    rod([k*7,-7,0],[k*7,1,0],.55,.65,trims,frame);
    const stop=group([0,0,0],frame);jaws.push(stop);
    sc('box',[k*3,0,0],[3,.8,2.1],trims,stop);
    sc('box',[k*.5,0,0],[.5,1,2.25],rail,stop);
    sc('ball',[k*2,0,2.1],[.48,.48,.48],gold,stop);
   }
  }else if(!wheel){
   const points=Array.from({length:19},(_,j)=>carrier(at,g,j/36));
   for(const sign of [-1,1])tube(points.map(v=>add(v,[sign*2,-2,0])),.37,trims,layer,24);
   if(g.drive==='pump')points.forEach((v,j)=>{if(j%3===0)rod(add(v,[-2,-2,0]),add(v,[2,-2,0]),.45,.45,rail,layer);});
  }
  return {at,to,pivot,jaws,axle,catcher,wheel,buckets,cords};
 }
 function routeFor(s){
  if(stageRoutes.has(s.id))return stageRoutes.get(s.id);
  const route=new T.Group(),base=new T.Group();S.add(route);route.add(base);
  s.paths.forEach((p,i)=>path(p,base,i,s));
  const marble=sc('ball',s.start,[1.9,1.9,1.9],marbleM,route);marble.userData.dynamic=true;
  // A glowing golden marble that lights the channel around it.
  marble.add(halo(0xffc35a,7.5,.8));const shine=new T.PointLight(0xffb84d,2.2,46,1.6);marble.add(shine);
  torus([0,0,0],.92,.055,m(0xffe8c1),marble).rotation.y=.64;

  // A showcase level replaces its last gate with a bespoke machine; the old gate is built but hidden.
  const showcase=showcaseType(s);let hidden=null;
  if(showcase){hidden=new T.Group();hidden.visible=false;route.add(hidden);}
  const gates=s.gates.map((g,i)=>makeGate(g,i,s,showcase&&i===s.gates.length-1?hidden:route));
  const show=showcase?buildShowcase(s,route,K):null;
  batch(base);
  const shutters=s.shutters.map((on,i)=>{
   if(!on)return null;
   const frame=group([0,0,0],route),bar=group([0,0,0],frame);
   for(const k of [-1,1]){
    sc('box',[k*4,4,0],[.75,7,.88],trims,frame);
    sc('ball',[k*4,11,0],[1.15,1.15,1.15],gold,frame);
   }
   sc('box',[0,11,0],[5,.7,1],rail,frame);
   const {lobes,twist}=s.gates[i].cam;
   const wings=[];
   for(const k of [-1,1]){
    const wing=group([4*k,0,0],bar);wings.push(wing);
    rod([0,0,0],[-4*k,0,0],.85,.56,gold,wing);
    for(let j=0;j<lobes;j++){
     const x=(j+.5)/lobes;
     const scale=1+1.45*Math.sin(x*Math.PI);
     sc(key==='tree'?'chip':key==='peak'?'cone':'ball',[-4*x*k,0,0],[3/lobes,scale,.58],j%2?rail:trims,wing).rotation.z=k*twist*.54;
    }
   }
   return {frame,bar,wings};
  });
  // Shortcuts: a gold ring high on the lift, a dotted leap and a landing ring.
  const shortcuts=[];
  s.gates.forEach((g,j)=>{
   if(!g.shortcut)return;
   const from=leapStart(s,j),to=s.paths[j+2][0],holder=group([0,0,0],route);
   const ring=group(from,holder);
   torus([0,0,0],4.4,.55,shortGold,ring);torus([0,0,0],5.6,.18,shortGlow,ring);
   ring.lookAt(V(leapPath(from,to,.08)));ring.add(halo(0xffcc55,16,.55));
   const dots=[];for(let n=1;n<16;n++){const d=sc('ball',leapPath(from,to,n/16),[.75,.75,.75],shortGlow,holder);dots.push(d);}
   torus(add(to,[0,-1.2,0]),5.2,.5,shortGold,holder,true);
   shortcuts.push({j,ring,dots});
  });
  // A hidden marble, and for the reef its sleeping clam.
  let secret=null;const place=secretPlaces(s);
  if(place){
   const look=MARBLES[place.id],prize=group(place.prize,route);
   const ball=sc('ball',[0,0,0],[2.3,2.3,2.3],new T.MeshStandardMaterial({color:look.light,emissive:look.light,emissiveIntensity:.55,roughness:.18,metalness:.3}),prize);
   prize.add(halo(look.light,15,.75));prize.add(new T.PointLight(look.light,2.4,60,1.6));
   const nest=place.spot?group(place.spot,route):null;
   if(nest){
    nest.rotation.y=bearing(key,place.spot);
    if(place.mode==='look'){
     for(let n=0;n<9;n++){const t=n/9*Math.PI*2;rod([4*Math.cos(t),-2.6,4*Math.sin(t)],[4*Math.cos(t+1.2),-1.6,4*Math.sin(t+1.2)],.5,.4,trims,nest);}
     sc('ball',[0,-3,0],[5,1.3,5],deep,nest);
    }else{
     const shellM=m(0xd9b7e8,.5);sc('ball',[0,-1.5,0],[6,1.6,4.6],shellM,nest);
     const lid=group([0,-1,-3.6],nest);sc('ball',[0,0,3.6],[6,1.4,4.6],shellM,lid);nest.userData.lid=lid;
     for(let n=0;n<7;n++)sc('ball',polar(n*51,4.6,-1),[.5,.5,.5],gold,nest);
     nest.add(halo(look.light,10,.35));
    }
   }
   secret={...place,prize,ball,nest};
  }
  // The ghost of the player's best clean clear.
  const ghost=sc('ball',s.start,[1.9,1.9,1.9],ghostM,route);ghost.add(halo(0xbfe6ff,9,.5));ghost.visible=false;ghost.renderOrder=4;
  const out={route,base,marble,gates,shutters,show,shortcuts,secret,ghost};stageRoutes.set(s.id,out);return out;
 }
 function activate(s){
  overview.visible=!s;outlines.forEach((o,i)=>o.visible=!s||i!==s.index);
  for(let i=0;i<stages.length;i++)stages[i].visible=true;
  for(const r of stageRoutes.values())r.route.visible=false;
  if(s){const r=routeFor(s);r.route.visible=true;r.marble.visible=true;return r;}
 }
 // Show another level's track too (the next section of a Full Biome Run), without its marble.
 function reveal(s){const r=routeFor(s);r.route.visible=true;r.marble.visible=false;return r;}
 const drawDrop=dropScene(key,S),drift=currents(S,key);
 function update(s,run,r,t,camera,reduced=false){
  living.update(s,run,t,reduced);
  if(!s)pins.forEach((p,i)=>p.scale.setScalar(i===chosen?3.2+(reduced?0:1.1*Math.sin(t*3.2)):2.8));
  drift(t,s,run,reduced);
  drawDrop(s&&run?run:{mode:'map'},reduced);
  for(const o of atmosphere)if(!s||o.i<0||Math.abs(o.i-s.index)<=1)o.update(reduced?0:t,s);
  if(!run||!r)return;
  r.shutters.forEach((gate,i)=>{
   if(!gate)return;
   const {frame,bar,wings}=gate;
   if(!frame.userData.placed){
    const at=f=>V(pointAt(s.paths[i],run.arcs[i],mix(f,f*f*(3-2*f),.28)));
    frame.position.copy(at(.55));frame.lookAt(at(.57));frame.userData.placed=true;
   }
   const open=run.shutter;
   bar.position.y=open*(key==='peak'?6:1.5);
   wings.forEach((wing,j)=>{
    const a=(j?1:-1)*open*1.56;
    wing.rotation.set(0,key==='reef'?a:0,key==='tree'?-a:key==='peak'?a*.42:0);
   });
  });
  if(r.show)updateShowcase(r.show,run,t,camera);
  for(const c of r.shortcuts){
   const live=run.mode==='gate'&&run.segment===c.j,hot=live&&run.inShortcut;
   c.ring.scale.setScalar(hot?1.3+.1*Math.sin(t*20):1+.06*Math.sin(t*4));
   c.dots.forEach((d,n)=>{d.visible=run.segment<=c.j;d.scale.setScalar(.75*(live?1+.5*Math.max(0,Math.sin(t*6-n*.6)):.8));});
  }
  if(r.secret){
   const x=r.secret;x.prize.rotation.y=t*1.6;x.ball.position.y=.8*Math.sin(t*2.2);
   if(x.nest?.userData.lid)x.nest.userData.lid.rotation.x=x.open?-1.1:-.15+.05*Math.sin(t*.8);
  }
  r.marble.position.copy(V(run.pos));r.marble.rotation.set(t*2.8,t*1.57,run.pos[0]*.35);

  r.gates.forEach(({at,pivot,jaws,axle,catcher,wheel,buckets,cords,gallery},i)=>{
   if(gallery){
    const riding=run.inside&&run.segment===i;
    gallery(riding?run:null,key==='tree'&&run.segment>i);return;
   }
   const active=run.mode==='gate'&&run.segment===i,g=s.gates[i],axis=run.axes[i];
   axle.rotation.z=wheel?wheel.angle+axis.x*Math.PI*2:axis.x*6.28+axis.pulse*.42;
   buckets.forEach((tray,k)=>{
    const f=(axis.x*2+(k+1)/5)%1;
    tray.position.copy(V(add(carrier(at,g,f/2),[0,-2.6,0])));
    tray.scale.setScalar(Math.min(1,f*9,(1-f)*9));
   });
   if(['tap','catch'].includes(g.drive)){
    pivot.rotation.z=.31*Math.sin(axis.x*6.28)+.76*axis.pulse;
    pivot.position.y=at[1]-1.8+axis.pulse*1.6;
   }else{
    pivot.position.copy(V(add(carrier(at,g,axis.x),[0,-1.8,0])));
    pivot.rotation.z=g.drive==='balance'?axis.v*.65:axis.pulse*.12;
    if(wheel)pivot.rotation.z+=axis.pulse*.56;
   }
   jaws.forEach((jaw,k)=>jaw.position.x=(k?1:-1)*jawGap(g,axis.x));
   const flight=active&&run.flight;
   const demo=active&&!flight?Math.pow(Math.max(0,Math.cos((axis.x-.5)*Math.PI*2)),4):0;
   const open=flight?(flight.caught?1:flight.extension):run.down?1:demo;
   const folded=1-open;
   if(g.drive==='catch'&&s.index>=5){
    const raised=flight?Math.min(1,run.phase/.36):open;
    catcher.position.y=s.exits[i][1]-2-9*(1-raised);
   }
   catcher.children.forEach((leaf,k)=>leaf.rotation.z=(k?1:-1)*(folded*1.43));
   for(const wind of cords)wind(open);
   if(pivot.userData.clam)pivot.userData.clam.rotation.x=run.down?1.3:.18;
  });
 }
 return {S,activate,update,reveal,progress};
}
