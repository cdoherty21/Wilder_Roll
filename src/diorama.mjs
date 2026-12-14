// The diorama worlds, after the reference art: each biome stands on a round base,
// every track rests on something (redwood boughs, granite ledges, coral shelves),
// and each biome gets its own dense, glowing set of landmarks. Purely visual.
//
// Sightlines: the follow camera always looks inward at the marble from outside and
// a little above, so decoration either stays inward of the local tracks (behind the
// marble) or sits low on the base away from the first level's track. A support is
// left out wherever it would roof over a lower track.
import * as T from 'three';
import {surface,spine,radius,width,trackingPoint,bearing} from './terrain.ts';
import {STEP,BASE} from './campaign-data.mjs';
import {sample} from './trail.mjs';
import {addWildlife} from './wildlife.mjs';
import {tex,halo,instanced,aim,merge,mat4} from './artkit.mjs';

import {PLINTH} from './drop.ts';
export {PLINTH};
const TAU=Math.PI*2,V=p=>new T.Vector3(...p);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function mapped(map,fallback,o={}){return new T.MeshStandardMaterial({map:map||null,color:map?(o.tint??0xffffff):fallback,roughness:o.roughness??.9,metalness:o.metalness??0,flatShading:!!o.flat,side:o.side??T.FrontSide,alphaTest:o.alphaTest??0,transparent:!!o.transparent,opacity:o.opacity??1,depthWrite:o.depthWrite??true,emissive:o.emissive??0x000000,emissiveIntensity:o.emissiveIntensity??1,vertexColors:!!o.vertexColors});}
function repeatTex(t,u,v){if(!t)return null;const c=t.clone();c.needsUpdate=true;c.repeat.set(u,v);return c;}
const lit=(c,e=1.4)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.4});
export function trunkRadius(y){const i=Math.max(0,Math.min(10,(y-BASE)/STEP));return (31-1.68*i)*width('tree',y);}

// ---------- track analysis ----------
function densify(path,step){
 let L=0,prev=sample(path,0);for(let i=1;i<=40;i++){const q=sample(path,i/40);L+=dist(prev,q);prev=q;}
 const n=Math.max(2,Math.ceil(L/step));return Array.from({length:n+1},(_,k)=>sample(path,k/n));
}
function analyse(key,cfg){
 const all=[],B=720,bins=Array.from({length:B},()=>[]);
 const binOf=th=>((Math.floor((th+Math.PI)/TAU*B)%B)+B)%B;
 cfg.stages.forEach((s,i)=>s.paths.forEach((path,j)=>{
  for(const p of densify(path,6)){
   const [cx,cz]=spine(key,p[1]),r=Math.hypot(p[0]-cx,p[2]-cz),th=Math.atan2(p[0]-cx,p[2]-cz);
   const q={p,i,j,y:p[1],r,th,cx,cz};all.push(q);bins[binOf(th)].push(q);
  }
 }));
 // Smallest track radius near each height: decoration inward of this is behind the marble.
 const minR=new Float32Array(180).fill(1e9);
 for(const q of all){const b=Math.floor(q.y/10);for(let k=b-4;k<=b+4;k++)if(k>=0&&k<180)minR[k]=Math.min(minR[k],q.r);}
 const inner=y=>minR[Math.max(0,Math.min(179,Math.floor(y/10)))];
 // Would a support under p (spanning radially from innerR outward to p) roof over a lower track?
 function covered(pt,innerR,reach=6,depth=15){
  const w=16/Math.max(40,pt.r),k=Math.ceil(w/(TAU/B)),b=binOf(pt.th);
  for(let d=-k;d<=k;d++)for(const q of bins[(b+d+B)%B]){
   const dy=pt.y-q.y;if(dy<=2)continue;
   if(dy>depth+.4*(Math.max(0,pt.r-q.r)+4))continue;
   if(q.r<innerR-4||q.r>pt.r+reach)continue;
   let dth=Math.abs(q.th-pt.th);if(dth>Math.PI)dth=TAU-dth;if(dth*q.r>14)continue;
   return true;
  }
  return false;
 }
 // Could something standing at (x,z), h tall and about w wide, hide a low track from the
 // follow camera? Checks the actual camera-to-marble line for every low track point.
 const low=all.filter(q=>q.y<480).map(q=>{
  const s=cfg.stages[q.i],[tx,tz]=trackingPoint(key,q.p),a=bearing(key,q.p)+.08;
  return {q,cx:tx+338*Math.cos(.17)*Math.sin(a),cz:tz+338*Math.cos(.17)*Math.cos(a),cy:s.low+STEP*.43+(q.y-s.low-STEP*.5)*.74+338*Math.sin(.17)};
 });
 function clearGround(x,z,h,w=10){
  for(const {q,cx,cz,cy} of low){
   const dx=x-q.p[0],dz=z-q.p[2];if(Math.hypot(dx,dz)<w+8&&h>q.y-6)return false;
   const ex=cx-q.p[0],ez=cz-q.p[2],L2=ex*ex+ez*ez,f=(dx*ex+dz*ez)/L2;if(f<=0||f>=1)continue;
   const lat=Math.abs(dx*ez-dz*ex)/Math.sqrt(L2),rayY=q.y+f*(cy-q.y);
   if(lat<w+6&&h>rayY-2)return false;
  }
  return true;
 }
 // Exact check: does a box (centre, quaternion, local min/max) cut any camera-to-marble line?
 const cams=all.map(q=>{const s=cfg.stages[q.i],[tx,tz]=trackingPoint(key,q.p),a=bearing(key,q.p)+.08;
  return new T.Vector3(tx+338*Math.cos(.17)*Math.sin(a),s.low+STEP*.43+(q.y-s.low-STEP*.5)*.74+338*Math.sin(.17),tz+338*Math.cos(.17)*Math.cos(a));});
 all.forEach((q,n)=>q.cam=cams[n]);
 const inv=new T.Quaternion(),va=new T.Vector3(),vb=new T.Vector3();
 function boxClear(center,quat,min,max){
  const c=V(center),[cx,cz]=[center[0],center[2]],th=Math.atan2(cx-spine(key,center[1])[0],cz-spine(key,center[1])[1]);
  inv.copy(quat).invert();const span=Math.max(...max.map(Math.abs),...min.map(Math.abs));
  const k=Math.ceil((.5+span/Math.max(60,Math.hypot(cx,cz)))/(TAU/B)),b=binOf(th);
  for(let d=-k;d<=k;d++)for(const q of bins[(b+d+B)%B]){
   if(q.y>center[1]+max[1]+4||q.y<center[1]+min[1]-160)continue;
   va.set(...q.p).sub(c).applyQuaternion(inv);vb.copy(q.cam).sub(c).applyQuaternion(inv);
   // Stop just short of the marble itself (as the follow camera's check does).
   const dir=vb.clone().sub(va),len=dir.length();va.addScaledVector(dir,2.2/len);
   let t0=0,t1=1,hit=true;
   for(const ax of ['x','y','z']){const i='xyz'.indexOf(ax),o=va[ax],dd=vb[ax]-va[ax],lo=min[i]-.5,hi=max[i]+.5;
    if(Math.abs(dd)<1e-9){if(o<lo||o>hi){hit=false;break;}continue;}
    let ta=(lo-o)/dd,tb=(hi-o)/dd;if(ta>tb)[ta,tb]=[tb,ta];t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1){hit=false;break;}}
   if(hit)return false;
  }
  return true;
 }
 function candidates(step){
  const out=[];
  cfg.stages.forEach((s,i)=>s.paths.forEach((path,j)=>{
   const pts=densify(path,step);
   pts.forEach((p,k)=>{if(k===0&&j>0)return;const [cx,cz]=spine(key,p[1]),a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)];
    out.push({p,i,j,k,n:pts.length,y:p[1],cx,cz,r:Math.hypot(p[0]-cx,p[2]-cz),th:Math.atan2(p[0]-cx,p[2]-cz),t:[b[0]-a[0],b[1]-a[1],b[2]-a[2]]});});
  }));
  return out;
 }
 // The bearing at height band i that stays furthest from that band's tracks.
 function clearAngle(i,seed=0){
  let best=0,score=-1;
  for(let n=0;n<72;n++){
   const a=((seed+n*5)%360)*Math.PI/180-Math.PI;
   let c=9;for(const q of all){if(q.i!==i)continue;let d=Math.abs(q.th-a);if(d>Math.PI)d=TAU-d;if(d<c)c=d;}
   if(c>score){score=c;best=a;}
  }
  return best;
 }
 return {all,inner,covered,clearGround,candidates,clearAngle,boxClear};
}

// ---------- shared pieces ----------
function rodGeo(){return new T.CylinderGeometry(.62,1,1,7,1).translate(0,.5,0);}
function placeRod(a,b,r){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);return {p:a,s:[r,l,r],q:aim(d)};}
// Compact support with a diagonal toe instead of a slab. Its widest
// section stays inside the existing scenery clearance box.
function outcropGeo(seed,reef=false){
 const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=Math.sin(x*17+y*13+z*23+seed)*.055;
  p.setXYZ(i,(x*.44+noise)*(reef?.91:1),y*.5-z*(reef?.21:.37),z*.50+noise*.45);
 }
 g.computeVertexNormals();return g;
}
function radialQuat(th,tilt=0){return new T.Quaternion().setFromEuler(new T.Euler(tilt,th,0,'YXZ'));}
function plinth(key,root){
 const R=PLINTH[key],H=key==='tree'?72:170,top=key==='tree'?1:0;
 const floorMap=key==='tree'?tex.floor():key==='peak'?tex.meadow():tex.sand();
 const capM=mapped(repeatTex(floorMap,R/85,R/85),{tree:0x55693a,peak:0x6f9150,reef:0xd8bf92}[key],{roughness:.95});
 if(key!=='tree'){
  // Keep the original playable floor flat; cut only the outside silhouette.
  // Angular mountain talus and a lower, softly eroded sand bed are distinct.
  const N=112,edge=(a)=>R*(1.015+(key==='peak'?.075:.054)*Math.pow(.5+.5*Math.cos((key==='peak'?5:3)*a+.44),2)+.026*(.5+.5*Math.sin(a*(key==='peak'?11:7))));
  const P=[0,top,0],UV=[.5,.5],I=[];
  for(let j=0;j<N;j++){const a=j/N*TAU,r=edge(a),x=Math.sin(a)*r,z=Math.cos(a)*r;P.push(x,top,z);UV.push(.5+x/(2*R),.5+z/(2*R));I.push(0,1+j,1+(j+1)%N);}
  const sheet=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(P,3)).setAttribute('uv',new T.Float32BufferAttribute(UV,2));sheet.setIndex(I);sheet.computeVertexNormals();
  root.add(new T.Mesh(sheet,capM));
  const skirt=[],cols=[],indices=[];
  const light=new T.Color(key==='peak'?0x717575:0xa29473),dark=new T.Color(key==='peak'?0x393e47:0x51655d);
  for(let k=0;k<3;k++)for(let j=0;j<N;j++){
   const a=j/N*TAU,r=edge(a)*(k===0?1:k===1?(key==='peak'?.99:.96):.84),depth=key==='peak'?148:86;
   const y=top-(k===0?0:k===1?depth*.43:depth)*(1+.13*Math.sin(6*a)+.08*Math.cos(13*a));
   skirt.push(Math.sin(a)*r,y,Math.cos(a)*r);
   const color=light.clone().lerp(dark,.17+k*.28+.11*Math.sin(a*11));cols.push(color.r,color.g,color.b);
   if(k){const i=k*N+j,n=k*N+(j+1)%N;indices.push(i-N,n-N,i,i,n-N,n);}
  }
  const body=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(skirt,3)).setAttribute('color',new T.Float32BufferAttribute(cols,3));
  body.setIndex(indices);body.computeVertexNormals();root.add(new T.Mesh(body,mapped(null,0xffffff,{side:T.DoubleSide,vertexColors:true,flat:true})));
  return {R,top};
 }
 const cap=new T.Mesh(new T.CircleGeometry(R,128),capM);cap.rotation.x=-Math.PI/2;cap.position.y=top;root.add(cap);
 const sideM=mapped(repeatTex(tex.strata(key),Math.max(3,Math.round(R*TAU/(H*5))),1),{tree:0x5a3d26,peak:0x7d7f86,reef:0xc0a07a}[key],{roughness:.95});
 const side=new T.Mesh(new T.CylinderGeometry(R,R*.97,H,128,1,true),sideM);side.position.y=top-H/2;root.add(side);
 const wood=mapped(null,key==='reef'?0x3b2a1e:0x2a1d14,{roughness:.6}),brass=new T.MeshStandardMaterial({color:0xd6a447,metalness:.75,roughness:.3});
 const foot=new T.Mesh(new T.CylinderGeometry(R*1.03,R*1.06,H*.22,128),wood);foot.position.y=top-H-H*.11;root.add(foot);
 const trim=new T.Mesh(new T.TorusGeometry(R*1.03,Math.max(1.6,R*.006),6,160),brass);trim.rotation.x=Math.PI/2;trim.position.y=top-H;root.add(trim);
 return {R,top};
}
function rimRocks(key,root,rng,A,mat,moss){
 const R=PLINTH[key],items=[],caps=[];
 const n=key==='tree'?46:120;
 for(let k=0;k<n;k++){const a=k/n*TAU+rng()*.05,rr=R-6-rng()*16,x=Math.sin(a)*rr,z=Math.cos(a)*rr,s=(key==='tree'?7:20)*(.6+rng()*.9);
  if(!A.clearGround(x,z,s*.9,s))continue;
  items.push({p:[x,s*.25,z],s:[s,s*.6,s*.8],r:[rng(),rng()*6,rng()*.5]});
  if(moss&&rng()<.6)caps.push({p:[x,s*.75,z],s:[s*.8,s*.18,s*.65],r:[0,rng()*6,0]});}
 instanced(new T.IcosahedronGeometry(1,1),mat,items,root,'rim rocks');
 if(moss)instanced(new T.IcosahedronGeometry(1,1),moss,caps,root,'moss caps');
}
// A strip of water hugging a surface: pts are [left,right] pairs from top to bottom.
function ribbon(pairs,mat,root){
 const P=[],U=[],I=[];let v=0;
 pairs.forEach(([a,b],k)=>{if(k)v+=dist(a,pairs[k-1][0])/60;P.push(...a,...b);U.push(0,v,1,v);if(k)I.push(k*2-2,k*2,k*2-1,k*2-1,k*2,k*2+1);});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 const m=new T.Mesh(g,mat);root.add(m);return m;
}
function flowMat(tint=0xffffff,opacity=.92){
 const map=tex.flow();const m=new T.MeshBasicMaterial({map:map?map.clone():null,color:map?tint:0x7fe3ee,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
 if(m.map)m.map.needsUpdate=true;return m;
}
function fireflies(root,atmosphere,count,area,color,size){
 const map=tex.halo();if(!map)return;
 const P=new Float32Array(count*3),seed=[];
 for(let i=0;i<count;i++){const p=area(i);P.set(p,i*3);seed.push(p);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));
 const pts=new T.Points(g,new T.PointsMaterial({map,color,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.9}));root.add(pts);
 return {pts,seed,g};
}

export function buildWorld(key,cfg,S,atmosphere,rng){
 const root=new T.Group();root.name='diorama';S.add(root);
 const A=analyse(key,cfg);
 plinth(key,root);
 ({tree:treeWorld,peak:peakWorld,reef:reefWorld})[key](key,cfg,root,atmosphere,rng,A);
 return root;
}

// ======================= REDWOOD =======================
function treeWorld(key,cfg,root,atmosphere,rng,A){
 const bark=mapped(repeatTex(tex.bark(),2,3),0x7a4428,{tint:0x8a5434,roughness:.9});
 const barkDark=mapped(repeatTex(tex.bark(),1,2),0x5c3420,{tint:0x6a3c24,roughness:.95});
 const moss=mapped(null,0x5d8a34,{roughness:1,flat:true});
 const rockM=mapped(repeatTex(tex.granite(),1,1),0x77746a,{tint:0x8a877c,flat:true});
 const rod=rodGeo();
 // Boughs under the tracks: each rises from the trunk to cradle the channel, with a cross plank.
 const boughs=[],planks=[],leafy=[];
 for(const c of A.candidates(24)){
  if(c.i===3&&c.y>520&&c.y<600)continue;
  const R=trunkRadius(c.y),inner=R*.85;
  if(c.r<R+6||A.covered(c,inner))continue;
  const dir=[Math.sin(c.th),0,Math.cos(c.th)],from=[c.cx+dir[0]*inner,c.y-26,c.cz+dir[2]*inner],to=[c.p[0]-dir[0]*1.5,c.y-4.2,c.p[2]-dir[2]*1.5];
  boughs.push({...placeRod(from,to,2.6+(c.y<500?1.4:0)),i:c.i});
  planks.push({p:[c.p[0],c.y-3.3,c.p[2]],s:[8.4,1,2.6],r:[0,Math.atan2(c.t[0],c.t[2]),0],i:c.i});
  if(rng()<.35)leafy.push({p:[from[0]*.5+to[0]*.5,(from[1]+to[1])/2-2,from[2]*.5+to[2]*.5],s:[7,3,6],r:[rng(),rng()*6,0],c:[0x4f7a30,0x6a8e3a,0x3f6a2c][k3(rng)],i:c.i});
 }
 const plankM=mapped(repeatTex(tex.planks(),1,1),0xc89a62,{tint:0xd8a86a}),leafM=mapped(null,0xffffff,{flat:true,roughness:1}),box=new T.BoxGeometry(1,1,1),ico=new T.IcosahedronGeometry(1,1);
 for(let i=0;i<10;i++){
  instanced(rod,barkDark,boughs.filter(b=>b.i===i),root,'boughs '+i);
  instanced(box,plankM,planks.filter(b=>b.i===i),root,'planks '+i);
  instanced(ico,leafM,leafy.filter(b=>b.i===i),root,'moss '+i);
 }
 // Root flares across the base, clear of the first level's track.
 const roots=[];
 for(let k=0;k<16;k++){
  const a=k/16*TAU+rng()*.2,R0=trunkRadius(30),pts=[];
  for(let n=0;n<=4;n++){const f=n/4,rr=R0*.8+f*(120+rng()*120),y=34*(1-f)**1.6;pts.push([Math.sin(a+f*.25)*rr,y,Math.cos(a+f*.25)*rr]);}
  if(!pts.slice(2).every(p=>A.clearGround(p[0],p[2],p[1]+10,10)))continue;
  for(let n=0;n<4;n++)roots.push(placeRod(pts[n],pts[n+1],(11-n*2.5)));
 }
 instanced(rod,bark,roots,root,'root flares');
 // Glowing hollows: an amber room inside the trunk, with a bark lip and glass cups on shelves.
 const glowM=lit(0xffa13d,1.7),cupM=new T.MeshStandardMaterial({color:0xffe3a6,emissive:0xffb54d,emissiveIntensity:1.3,transparent:true,opacity:.85,roughness:.1});
 const lipM=mapped(repeatTex(tex.bark(),1,1),0x3c2414,{tint:0x4a2c18});
 for(let i=0;i<10;i++){
  if(i===3)continue;
  const s=cfg.stages[i],big=i===2||i===5,a=A.clearAngle(i,i*61+20),y=s.low+(big?50:44+rng()*40),R=trunkRadius(y),[cx,cz]=spine(key,y);
  const n=[Math.sin(a),0,Math.cos(a)],w=Math.min(R*.55,big?17:11),h=big?34:20;
  const g=new T.Group();g.position.set(cx+n[0]*(R+1.6),y,cz+n[2]*(R+1.6));g.rotation.y=a;root.add(g);
  const back=new T.Mesh(new T.CircleGeometry(1,24),glowM);back.scale.set(w,h/2,1);g.add(back);
  const lip=new T.Mesh(new T.TorusGeometry(1,.16,6,28),lipM);lip.scale.set(w+1,h/2+1,6);g.add(lip);
  for(let sh=0;sh<(big?3:2);sh++){
   const yy=-h*.28+sh*h*.24;const plank=new T.Mesh(new T.BoxGeometry(w*1.5,.8,3),lipM);plank.position.set(0,yy,.6);g.add(plank);
   for(let c=0;c<3;c++){const cup=new T.Mesh(new T.CylinderGeometry(1.4,.7,2.6,10),cupM);cup.position.set((c-1)*w*.45,yy+1.7,1.2);g.add(cup);}
  }
  const hl=halo(0xffb24a,h*2.6,.55);hl.position.z=3;g.add(hl);
  if(big){const lamp=new T.PointLight(0xffa64a,3,120,1.6);lamp.position.set(0,0,8);g.add(lamp);}
 }
 // Shelf mushrooms on the trunk and tall mushrooms on the forest floor.
 const capGeo=new T.SphereGeometry(1,16,6,0,TAU,0,Math.PI/2),gillGeo=new T.CircleGeometry(1,16);
 const caps=[],gills=[],stems=[];
 for(let k=0;k<70;k++){
  const i=k%10,y=cfg.stages[i].low+10+rng()*130,a=rng()*TAU,R=trunkRadius(y),[cx,cz]=spine(key,y);
  if(i===3||R+14>A.inner(y)-6)continue;
  const n=[Math.sin(a),0,Math.cos(a)];
  for(let m=0;m<3+(k%3);m++){
   const s=3+rng()*4.5,yy=y+m*4.2-(rng()*3),out=R+s*.55;
   const p=[cx+n[0]*out,yy,cz+n[2]*out];caps.push({p,s:[s,s*.36,s],r:[0,a,0],c:[0xc4703a,0xd99055,0xb4592c,0xe2a865][(k+m)%4]});
   gills.push({p:[p[0],p[1]-.05,p[2]],s:[s*.96,s*.96,1],r:[Math.PI/2,0,0]});
  }
 }
 for(let k=0;k<9;k++){
  const a=rng()*TAU,rr=70+rng()*200,x=Math.sin(a)*rr,z=Math.cos(a)*rr,h=10+rng()*16,s=7+rng()*7;
  if(!A.clearGround(x,z,h+s*.45,s))continue;
  stems.push({p:[x,1,z],s:[s*.22,h,s*.22],r:[0,0,(rng()-.5)*.3]});caps.push({p:[x,h,z],s:[s,s*.45,s],c:[0xc4703a,0xd99055,0xe8b277][k%3]});gills.push({p:[x,h-.05,z],s:[s*.95,s*.95,1],r:[Math.PI/2,0,0]});
 }
 instanced(capGeo,mapped(null,0xffffff,{roughness:.7}),caps,root,'mushroom caps');
 instanced(gillGeo,mapped(null,0xf2dcb4,{side:T.DoubleSide}),gills,root,'mushroom gills');
 instanced(rodGeo(),mapped(null,0xf0e0c0),stems,root,'mushroom stems');
 // Fern crowns: fronds spray out of the trunk, always inward of the tracks at their height.
 const frondGeo=new T.PlaneGeometry(1,1,1,6).translate(0,.5,0),fp=frondGeo.attributes.position;
 for(let i=0;i<fp.count;i++){const y=fp.getY(i);fp.setZ(i,-.45*y*y);}frondGeo.computeVertexNormals();
 const frondM=mapped(tex.frond(),0x5b8a33,{side:T.DoubleSide,alphaTest:.45,roughness:.85});
 const fronds=[],cones=[];
 for(let k=0;k<900;k++){
  const y=280+Math.pow(rng(),.7)*1330,R=trunkRadius(y),[cx,cz]=spine(key,y),room=A.inner(y)-R-10;
  if(room<14||y>490&&y<605)continue;
  const a=rng()*TAU,len=Math.min(room*(.8+rng()*.4),y>1300?70:52),el=.2+rng()*.9;
  const d=[Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el)];
  const q=aim(d).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),rng()*TAU));
  fronds.push({p:[cx+Math.sin(a)*R*.9,y,cz+Math.cos(a)*R*.9],s:[len*.36,len,1],q});
  if(y>900&&rng()<.22)cones.push({p:[cx+Math.sin(a)*(R+len*.45),y+len*.2-6,cz+Math.cos(a)*(R+len*.45)],s:[2.2,3.6,2.2],r:[Math.PI,rng()*6,0]});
 }
 // Ground ferns.
 for(let k=0;k<70;k++){
  const a=rng()*TAU,rr=60+rng()*255,x=Math.sin(a)*rr,z=Math.cos(a)*rr;
  if(!A.clearGround(x,z,28,22))continue;
  for(let m=0;m<6;m++){const b=m/6*TAU+rng(),el=.5+rng()*.6,len=18+rng()*12;fronds.push({p:[x,1,z],s:[len*.4,len,1],q:aim([Math.sin(b)*Math.cos(el),Math.sin(el),Math.cos(b)*Math.cos(el)]).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),b))});}
 }
 instanced(frondGeo,frondM,fronds,root,'fronds');
 instanced(new T.ConeGeometry(1,1,8),mapped(repeatTex(tex.bark(),1,1),0x6a3f1f,{tint:0x8a5a30,flat:true}),cones,root,'pinecones');
 rimRocks(key,root,rng,A,rockM,moss);
 // A stream from the roots to the rim, spilling over the edge of the base.
 const sa=A.clearAngle(0,140),dirS=[Math.sin(sa),0,Math.cos(sa)],side=[dirS[2],0,-dirS[0]],R=PLINTH.tree;
 if(A.clearGround(dirS[0]*200,dirS[2]*200,1,10)){
  const water=flowMat(0xd8fbff,.9),pairs=[];
  for(let k=0;k<=10;k++){const rr=80+k*(R-80)/10,wob=Math.sin(k*1.3)*10,w=7+k*.6;const c=[dirS[0]*rr+side[0]*wob,1.6,dirS[2]*rr+side[2]*wob];pairs.push([[c[0]-side[0]*w,c[1],c[2]-side[2]*w],[c[0]+side[0]*w,c[1],c[2]+side[2]*w]]);}
  const end=pairs.at(-1);for(let k=1;k<=6;k++)pairs.push(end.map(p=>[p[0]+dirS[0]*k*.6,1.6-k*11,p[2]+dirS[2]*k*.6]));
  ribbon(pairs,water,root);
  atmosphere.push({i:-1,update(t){if(water.map)water.map.offset.y=-(t*.6)%1;}});
 }
 // Fireflies.
 const ff=fireflies(root,atmosphere,260,i=>{const y=20+rng()*1560,R=trunkRadius(y),a=rng()*TAU,rr=R+10+rng()*90,[cx,cz]=spine(key,y);return [cx+Math.sin(a)*rr,y,cz+Math.cos(a)*rr];},0xffd36b,5);
 if(ff)atmosphere.push({i:-1,update(t){const a=ff.g.attributes.position;for(let n=0;n<ff.seed.length;n++){const s=ff.seed[n];a.setXYZ(n,s[0]+6*Math.sin(t*.7+n),s[1]+4*Math.sin(t*1.1+n*2),s[2]+6*Math.cos(t*.6+n));}a.needsUpdate=true;ff.pts.material.opacity=.65+.3*Math.sin(t*2.1);}});
 // Brass gears set into the bark low on the trunk.
 const brass=new T.MeshStandardMaterial({color:0xd8a446,metalness:.8,roughness:.28});
 for(const [i,seed] of [[0,200],[1,30]]){
  const y=cfg.stages[i].low+70,a=A.clearAngle(i,seed),R=trunkRadius(y),[cx,cz]=spine(key,y),gear=new T.Group();
  gear.position.set(cx+Math.sin(a)*(R+1),y,cz+Math.cos(a)*(R+1));gear.rotation.y=a;root.add(gear);
  gear.add(new T.Mesh(new T.TorusGeometry(9,1.4,8,32),brass));
  for(let k=0;k<12;k++){const b=k/12*TAU,tooth=new T.Mesh(new T.BoxGeometry(2.4,2.6,2),brass);tooth.position.set(Math.cos(b)*10.6,Math.sin(b)*10.6,0);tooth.rotation.z=b;gear.add(tooth);}
  for(let k=0;k<4;k++){const sp=new T.Mesh(new T.BoxGeometry(18,1.1,1),brass);sp.rotation.z=k*Math.PI/4;gear.add(sp);}
  atmosphere.push({i,update(t){gear.rotation.z=t*(i?.4:-.3);}});
 }
}
const k3=rng=>Math.floor(rng()*3);

// ======================= ALPINE =======================
function peakWorld(key,cfg,root,atmosphere,rng,A){
 addWildlife(key,cfg,root,atmosphere);
 const granite=mapped(repeatTex(tex.granite(),1,3),0x8a8c92,{tint:0xa4a6ac,flat:true,roughness:.92});
 const snow=mapped(null,0xf2f8ff,{flat:true,roughness:.7});
 // Sparse outcrops connect the track to the cliff; no repeated floor plates.
 const ledges=[],caps=[],icicles=[],boulders=[],ledgePines=[];
 for(const c of A.candidates(10)){
  if(c.k!==Math.floor(c.n/2)||(c.j+c.i)%2===0)continue;
  const a=c.th,sr=Math.hypot(...[0,2].map(k=>surface(key,a,c.y)[k]-[c.cx,0,c.cz][k]));
  const inner=sr*.97;if(c.r<inner+8||A.covered(c,inner,6,44))continue;
  const L=Math.min(c.r+4-inner,66),mid=inner+L/2,p=[c.cx+Math.sin(a)*mid,c.y-15,c.cz+Math.cos(a)*mid];
  if(!A.boxClear(p,radialQuat(a),[-12.5,-32,-L/2],[12.5,12.6,L/2+1]))continue;
  ledges.push({p,s:[18,29,L],q:radialQuat(a),i:c.i,c:[0xa9a7a2,0x9a9a9e,0xb3ada3,0x8f9196,0xa59d92,0xbab4a8][Math.floor(rng()*6)]});
  if(c.y>925&&(c.i+c.j)%3===0)caps.push({p:[p[0],c.y-3.2,p[2]],s:[16,4,Math.min(L*.37,45)],q:radialQuat(a),i:c.i,c:c.y>860?0xf3f8ff:[0x6f9a48,0x7ea852,0x5e8a3e][Math.floor(rng()*3)]});
  if(rng()<.18){const s=5+rng()*6,rr=c.r-4;boulders.push({p:[c.cx+Math.sin(a)*rr+(rng()-.5)*8,c.y-9-rng()*6,c.cz+Math.cos(a)*rr+(rng()-.5)*8],s:[s,s*.9,s],r:[rng(),rng()*6,0],c:0x9fa0a4,i:c.i});}
  if(c.y<1050&&rng()<.4){const h=14+rng()*14,rr=inner+L*(.12+rng()*.4);ledgePines.push({p:[c.cx+Math.sin(a)*rr,c.y-3.5,c.cz+Math.cos(a)*rr],s:[h*.55,h,h*.55],r:[0,rng()*6,0],c:[0x2f5a46,0x3b6a4c,0x24493c][Math.floor(rng()*3)],snow:c.y>600});}
  if(c.y>900&&rng()<.5)for(let n=0;n<3;n++){const rr=c.r-2-n*5;icicles.push({p:[c.cx+Math.sin(a)*rr+(rng()-.5)*10,c.y-17,c.cz+Math.cos(a)*rr+(rng()-.5)*10],s:[1.2,6+rng()*7,1.2],r:[Math.PI,0,0],i:c.i});}
  if(rng()<.25){const s=4+rng()*5,rr=inner+L*.2;boulders.push({p:[c.cx+Math.sin(a)*rr,c.y-3,c.cz+Math.cos(a)*rr],s:[s,s*.8,s],r:[rng(),rng()*6,0],c:c.y>880?0xeef6ff:0x9a9ca2,i:c.i});}
 }
 const lg=outcropGeo(17),capM=mapped(null,0xffffff,{flat:true,roughness:.85});
 granite.color.set(0xffffff);
 for(let i=0;i<10;i++){
  instanced(lg,granite,ledges.filter(b=>b.i===i),root,'granite outcrops '+i);
  instanced(lg,capM,caps.filter(b=>b.i===i),root,'sparse snow caps '+i);
  instanced(new T.ConeGeometry(1,1,6),new T.MeshStandardMaterial({color:0xcff2ff,roughness:.15,transparent:true,opacity:.85}),icicles.filter(b=>b.i===i),root,'icicles '+i);
  instanced(new T.IcosahedronGeometry(1,0),mapped(null,0xffffff,{flat:true}),boulders.filter(b=>b.i===i),root,'boulders '+i);
 }
 // Snowy pines on the rock faces and the meadow.
 const pine=merge([{g:new T.CylinderGeometry(.12,.16,.7,6),m:mat4([0,.35,0])},{g:new T.ConeGeometry(.9,1.2,8),m:mat4([0,1.1,0])},{g:new T.ConeGeometry(.7,1,8),m:mat4([0,1.6,0])},{g:new T.ConeGeometry(.48,.8,8),m:mat4([0,2.05,0])}]);
 const tips=merge([{g:new T.ConeGeometry(.5,.45,8),m:mat4([0,1.95,0])},{g:new T.ConeGeometry(.3,.35,8),m:mat4([0,2.35,0])}]);
 const pines=ledgePines.map(({snow:_,...p})=>p),snowTips=ledgePines.filter(p=>p.snow).map(({p,s,r})=>({p,s,r}));
 for(let k=0;k<1400;k++){
  const y=Math.pow(rng(),1.25)*1180,a=rng()*TAU,p=surface(key,a,y),[cx,cz]=spine(key,y),rr=Math.hypot(p[0]-cx,p[2]-cz);
  if(rr+20>A.inner(y)-10)continue;
  const h=14+rng()*16,q=[cx+Math.sin(a)*(rr-2),y-2,cz+Math.cos(a)*(rr-2)];
  pines.push({p:q,s:[h*.55,h,h*.55],r:[0,rng()*6,0],c:[0x2f5a46,0x3b6a4c,0x24493c,0x4a7656][k%4]});
  if(y>630)snowTips.push({p:q,s:[h*.55,h,h*.55],r:[0,0,0]});
 }
 for(let k=0;k<220;k++){
  const a=rng()*TAU,rr=radius(key,0)*.9+rng()*(PLINTH.peak-radius(key,0)*.9-30),x=Math.sin(a)*rr,z=Math.cos(a)*rr,h=16+rng()*20;
  if(!A.clearGround(x,z,h,h*.5))continue;
  pines.push({p:[x,0,z],s:[h*.55,h,h*.55],r:[0,rng()*6,0],c:[0x2f5a46,0x3b6a4c,0x24493c][k%3]});
 }
 instanced(pine,mapped(null,0xffffff,{flat:true,roughness:.85}),pines,root,'pines');
 instanced(tips,snow,snowTips,root,'pine snow');
 // The main waterfall is one continuous line through the cleft, independent of level heights.
 const water=flowMat(0xffffff,.92),sa=.47,highAngle=.70,from=1090;
 const angleAt=y=>sa+Math.atan2(Math.sin(highAngle-sa),Math.cos(highAngle-sa))*(y/from)+.10*Math.sin(y*.007);
 const falls=[];
 for(let n=0;n<=105;n++){
  const y=from*(1-n/105),a=angleAt(y),[x,z]=spine(key,y),p=surface(key,a,y),r=Math.hypot(p[0]-x,p[2]-z)+12;
  const w=(12+10*n/105+4*Math.sin(n*.21))/Math.max(20,r);
  falls.push([a-w,a+w].map(t=>{const v=surface(key,t,y);return [v[0]+14*Math.sin(t),y,v[2]+14*Math.cos(t)];}));
 }
 ribbon(falls,water,root);
 atmosphere.push({i:-1,update(t){if(water.map)water.map.offset.y=(t*1.1)%1;}});
 // Follow the same fall mesh, with independent streaks and a pool spray layer.
 const dropCount=64,dp=new Float32Array(dropCount*3),sprayGeo=new T.BufferGeometry();
 sprayGeo.setAttribute('position',new T.BufferAttribute(dp,3));
 const mist=new T.Points(sprayGeo,new T.PointsMaterial({color:0xe1fbff,map:tex.halo(),size:5.7,transparent:true,opacity:.66,depthWrite:false}));
 mist.frustumCulled=false;root.add(mist);
 const fallSpan=falls.length-1;
 atmosphere.push({i:-1,update(t){
  for(let j=0;j<dropCount;j++){
   const f=(j*.618+t*(.23+(j%5)*.035))%1,slot=j<48?Math.min(fallSpan-1,Math.floor(f*fallSpan)):fallSpan-1;
   const q=f*fallSpan%1,w=.15+.7*((j*.37)%1);
   const [a,b]=falls[slot],[c,d]=falls[slot+1];
   for(let k=0;k<3;k++){
    const u=a[k]+(b[k]-a[k])*w,v=c[k]+(d[k]-c[k])*w;
    dp[j*3+k]=u+(v-u)*(j<48?q:f);
   }
   dp[j*3]+=3*Math.cos(j);dp[j*3+2]+=4+3*Math.sin(j*2.3);
   if(j>=48){dp[j*3+1]+=4+25*Math.sin(f*Math.PI);dp[j*3]+=Math.cos(j)*f*24;dp[j*3+2]+=Math.abs(Math.sin(j))*f*32;}
  }
  sprayGeo.attributes.position.needsUpdate=true;
 }});
 // The creek across the meadow to the edge of the base, with a big water wheel.
 const [c0x,c0z]=spine(key,0),R0=Math.hypot(...[0,2].map(k=>surface(key,sa,0)[k]-[c0x,0,c0z][k]));
 const d=[Math.sin(sa),0,Math.cos(sa)],sd=[d[2],0,-d[0]],pairs=[];
 for(let k=0;k<=14;k++){const rr=R0+k*(PLINTH.peak-R0)/14,wob=Math.sin(k*.9)*24,w=20+k*.8,c=[d[0]*rr+sd[0]*wob,1.5,d[2]*rr+sd[2]*wob];pairs.push([[c[0]-sd[0]*w,1.5,c[2]-sd[2]*w],[c[0]+sd[0]*w,1.5,c[2]+sd[2]*w]]);}
 const end=pairs.at(-1);for(let k=1;k<=6;k++)pairs.push(end.map(p=>[p[0]+d[0]*k*1.4,1.5-k*28,p[2]+d[2]*k*1.4]));
 const creek=flowMat(0xffffff,.92);ribbon(pairs,creek,root);
 atmosphere.push({i:-1,update(t){if(creek.map)creek.map.offset.y=-(t*.5)%1;}});
 const wood=mapped(repeatTex(tex.planks(),1,1),0x7b4a2a,{tint:0x9a6a40});
 const wr=R0+(PLINTH.peak-R0)*.45,wpos=[d[0]*wr+sd[0]*34,24,d[2]*wr+sd[2]*34];
 if(A.clearGround(wpos[0],wpos[2],48,24)){
  const wheel=new T.Group();wheel.position.set(...wpos);wheel.rotation.y=Math.atan2(sd[0],sd[2]);root.add(wheel);
  const spin=new T.Group();spin.rotation.y=Math.PI/2;wheel.add(spin);
  spin.add(new T.Mesh(new T.TorusGeometry(22,1.8,6,32),wood));spin.add(new T.Mesh(new T.TorusGeometry(15,1.2,6,28),wood));
  for(let k=0;k<12;k++){const b=k/12*TAU,pad=new T.Mesh(new T.BoxGeometry(7,1.4,9),wood);pad.position.set(Math.cos(b)*22,Math.sin(b)*22,0);pad.rotation.z=b;spin.add(pad);
   const sp=new T.Mesh(new T.BoxGeometry(22,1,1),wood);sp.position.set(Math.cos(b)*11,Math.sin(b)*11,0);sp.rotation.z=b;spin.add(sp);}
  for(const k of [-1,1]){const post=new T.Mesh(new T.BoxGeometry(3,30,3),wood);post.position.set(k*8,-8,0);wheel.add(post);}
  atmosphere.push({i:0,update(t){spin.rotation.z=-t*.6;}});
 }
 // Three distinct trail portals; the remaining silhouette stays natural.
 const stone=mapped(repeatTex(tex.granite(),.5,.5),0x9a948a,{tint:0xb4ad9f,flat:true});
 const blocks=[],lamps=[];
 for(const c of A.candidates(9)){
  if(![0,3,7].includes(c.i)||c.j!==0||c.k!==Math.floor(c.n/2)||c.n<12||A.covered(c,c.r-9,10))continue;
  const yaw=Math.atan2(c.t[0],c.t[2]);
  for(let n=0;n<=8;n++){const b=n/8*Math.PI,lx=Math.cos(b)*9,ly=Math.sin(b)*13;
   const off=[Math.cos(yaw)*lx,0,-Math.sin(yaw)*lx];
   blocks.push({p:[c.p[0]+off[0],c.y-3+ly,c.p[2]+off[2]],s:[3.4,4,6],r:[0,yaw,b-Math.PI/2],order:'YXZ'});}
  for(const k of [-1,1]){const off=[Math.cos(yaw)*9*k,0,-Math.sin(yaw)*9*k];blocks.push({p:[c.p[0]+off[0],c.y-6,c.p[2]+off[2]],s:[4.2,6,6.6],r:[0,yaw,0]});}
  lamps.push([c.p[0],c.y+8.5,c.p[2]]);
 }
 instanced(new T.BoxGeometry(1,1,1),stone,blocks,root,'tunnel arches');
 const lampM=lit(0xffc66a,2);for(const p of lamps){const m=new T.Mesh(new T.SphereGeometry(1.3,10,8),lampM);m.position.set(...p);root.add(m);const h=halo(0xffc25e,16,.75);h.position.set(...p);root.add(h);}
 // Wildflowers and lupines on the meadow.
 const flowers=[];
 for(let k=0;k<900;k++){const a=rng()*TAU,rr=radius(key,0)*.86+rng()*(PLINTH.peak-radius(key,0)*.86-10),x=Math.sin(a)*rr,z=Math.cos(a)*rr;
  if(!A.clearGround(x,z,9,2))continue;const h=4+rng()*5;flowers.push({p:[x,h*.5,z],s:[1.1,h,1.1],c:[0x9a6ae0,0xb88cf0,0xf4f2ff,0xffd25a,0x7d8ef0][k%5]});}
 instanced(new T.ConeGeometry(1,1,6),mapped(null,0xffffff,{roughness:.6}),flowers,root,'lupines');
 rimRocks(key,root,rng,A,granite,mapped(null,0x5f8a44,{flat:true}));
 // Snowfall over the upper mountain.
 const fl=fireflies(root,atmosphere,700,()=>{const y=500+rng()*1250,a=rng()*TAU,rr=radius(key,y)+20+rng()*300,[cx,cz]=spine(key,y);return [cx+Math.sin(a)*rr,y,cz+Math.cos(a)*rr];},0xffffff,4);
 if(fl)atmosphere.push({i:-1,update(t){const a=fl.g.attributes.position;for(let n=0;n<fl.seed.length;n++){const s=fl.seed[n];a.setXYZ(n,s[0]+8*Math.sin(t*.4+n),500+((s[1]-500-t*14)%1250+1250)%1250,s[2]+8*Math.cos(t*.3+n));}a.needsUpdate=true;}});
}

// ======================= OCEAN =======================
function coralGeo(seed,depth=2,spread=.5){
 const parts=[];let s=seed;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 const grow=(p,dir,len,rad,d)=>{
  const q=p.map((v,i)=>v+dir[i]*len),l=len;
  const g=new T.CylinderGeometry(rad*.7,rad,l,6);parts.push({g,m:new T.Matrix4().compose(V(p).lerp(V(q),.5),aim(dir),new T.Vector3(1,1,1))});
  if(!d){parts.push({g:new T.SphereGeometry(rad*1.25,6,4),m:mat4(q)});return;}
  for(let k=0;k<3;k++){const a=r()*TAU+k*2.1,t=spread*(.6+r()*.6);let nd=[dir[0]+Math.cos(a)*t,dir[1]+.15,dir[2]+Math.sin(a)*t];const n=Math.hypot(...nd);nd=nd.map(v=>v/n);grow(q,nd,len*.74,rad*.68,d-1);}
 };
 grow([0,0,0],[0,1,0],.42,.085,depth);return merge(parts);
}
function reefWorld(key,cfg,root,atmosphere,rng,A){
 addWildlife(key,cfg,root,atmosphere);
 const porous=mapped(repeatTex(tex.porous(),1,3),0x1fb9a7,{tint:0xffffff,roughness:.85});
 const coralM=mapped(null,0xffffff,{roughness:.6,flat:true});
 // Mussel-like buttresses and colonies under select handoffs, not consecutive decks.
 const shelves=[],tufts=[],brains=[];
 const tuftCols=[0xff1467,0xff5a13,0x8734ff,0xff2333,0xffbc05,0x00ffbc,0xf609c7];
 for(const c of A.candidates(11)){
  if(c.k!==Math.floor(c.n/2)||(c.i+c.j)%3!==0)continue;
  const a=c.th,sr=Math.hypot(...[0,2].map(k=>surface(key,a,c.y)[k]-[c.cx,0,c.cz][k]));
  const inner=sr*.97;if(c.r<inner+8||A.covered(c,inner,6,40))continue;
  const L=Math.min(c.r+4-inner,43),mid=inner+L/2;
  if(!A.boxClear([c.cx+Math.sin(a)*mid,c.y-14,c.cz+Math.cos(a)*mid],radialQuat(a),[-12,-29,-L/2],[12,11.6,L/2+1]))continue;
  shelves.push({p:[c.cx+Math.sin(a)*mid,c.y-14,c.cz+Math.cos(a)*mid],s:[16,32,L],q:radialQuat(a),i:c.i,c:[0x6d9293,0x619182,0x567482,0x837a93,0x9f8f79,0x547787][Math.floor(rng()*6)]});
  if(rng()<.55){const rr=inner+L*(.1+rng()*.45),h=16+rng()*26;tufts.push({p:[c.cx+Math.sin(a)*rr,c.y-3.5,c.cz+Math.cos(a)*rr],s:[h,h,h],r:[0,rng()*6,0],c:tuftCols[Math.floor(rng()*7)],i:c.i});}
  if(rng()<.2){const rr=inner+L*.3,s=4+rng()*5;brains.push({p:[c.cx+Math.sin(a)*rr,c.y-3.5,c.cz+Math.cos(a)*rr],s:[s,s*.7,s],c:[0xaf11e8,0xff6335,0x20de91][k3(rng)],i:c.i});}
 }
 const lg=outcropGeo(29,true),cA=coralGeo(3),cB=coralGeo(8,2,.8),dome=new T.SphereGeometry(1,14,8,0,TAU,0,Math.PI/2);
 const brainM=mapped(repeatTex(tex.porous(),2,2),0xffffff,{roughness:.7});
 // Keep the saturated pigment under bright sunlight. Caustics follow world
 // height so all colonies catch the same ripples as they travel past.
 const waterTime={value:0};
 atmosphere.push({i:-1,update(t){waterTime.value=t;}});
 for(const mat of [coralM,brainM,porous]){
  mat.toneMapped=false;
  mat.onBeforeCompile=shader=>{
   shader.uniforms.uWaterTime=waterTime;
   shader.fragmentShader='uniform float uWaterTime;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec3 reefP=(vec4(-vViewPosition,1.0)*viewMatrix).xyz+cameraPosition;
    float glint=sin(reefP.x*.065+uWaterTime)+sin(reefP.z*.098+reefP.y*.11-uWaterTime*.76);
    float caustic=pow(max(0.,1.-abs(glint)),5.);
    totalEmissiveRadiance+=diffuseColor.rgb*(.19+caustic*.83)+vec3(.015,.085,.09)*caustic;`);
  };
 }
 for(let i=0;i<10;i++){
  instanced(lg,porous,shelves.filter(b=>b.i===i),root,'reef buttresses '+i);
  const tt=tufts.filter(b=>b.i===i);
  instanced(cA,coralM,tt.filter((_,k)=>k%2),root,'coral '+i);instanced(cB,coralM,tt.filter((_,k)=>!(k%2)),root,'coral b '+i);
  instanced(dome,brainM,brains.filter(b=>b.i===i),root,'brain coral '+i);
 }
 // Coral gardens on the pillar's face, inward of the tracks.
 const face=[];
 for(let k=0;k<900;k++){
  const y=Math.pow(rng(),1.1)*1500,a=rng()*TAU,p=surface(key,a,y),[cx,cz]=spine(key,y),rr=Math.hypot(p[0]-cx,p[2]-cz),h=18+rng()*40;
  if(rr+h>A.inner(y)-12)continue;
  face.push({p:[cx+Math.sin(a)*(rr-3),y-4,cz+Math.cos(a)*(rr-3)],s:[h,h,h],q:aim([Math.sin(a)*.5,1,Math.cos(a)*.5]),c:tuftCols[k%7]});
 }
 instanced(cA,coralM,face.filter((_,k)=>k%2),root,'face coral');instanced(cB,coralM,face.filter((_,k)=>!(k%2)),root,'face coral b');
 // Staghorn colonies fill the space inside the spiral. Reserve the entire
 // outer band for rails by sampling clearance up the length of each colony.
 const antlers=[];
 for(let j=0;j<54;j++){
  const a=j*2.39996,y=14+Math.floor(j/3)*80,p=surface(key,a,y),[x,z]=spine(key,y);
  const r=Math.hypot(p[0]-x,p[2]-z);
  let room=340;
  for(let h=0;h<=280;h+=10){
   const [u,v]=spine(key,y+h);
   room=Math.min(room,A.inner(y+h)-Math.hypot(p[0]-u,p[2]-v)-38);
  }
  const size=Math.min(room*.82,182+76*Math.sin(j*1.76), (1550-y)*.85);
  if(size<54)continue;
  antlers.push({p:[p[0]-.05*r*Math.sin(a),y-12,p[2]-.05*r*Math.cos(a)],q:aim([Math.sin(a)*.86,1,Math.cos(a)*.86]),s:[size,size,size],c:tuftCols[(j*3)%7]});
 }
 instanced(coralGeo(72,3,1.18),coralM,antlers,root,'giant branching staghorns');
 // Sand garden: corals, shells, starfish and pebbles on the base.
 const sandCoral=[],shells=[],stars=[],pebbles=[];
 const R0=radius(key,0)*.86,RP=PLINTH.reef;
 for(let k=0;k<700;k++){
  const a=rng()*TAU,rr=R0+rng()*(RP-R0-14),x=Math.sin(a)*rr,z=Math.cos(a)*rr,kind=k%5;
  if(kind<2){const h=14+rng()*34;if(!A.clearGround(x,z,h,h*.45))continue;sandCoral.push({p:[x,0,z],s:[h,h,h],r:[0,rng()*6,0],c:tuftCols[k%7]});}
  else if(kind===2){if(!A.clearGround(x,z,4,5))continue;shells.push({p:[x,2,z],s:[4+rng()*3,3,4+rng()*3],r:[-.2,rng()*6,0],c:[0xf4dcc4,0xf6c4b0,0xe8d8f0][k%3]});}
  else if(kind===3){if(!A.clearGround(x,z,2,4))continue;stars.push({p:[x,1.1,z],s:3+rng()*2.5,r:[0,rng()*6,0],c:[0xf2875a,0xe95e64,0xf5b04a][k%3]});}
  else{if(!A.clearGround(x,z,3,4))continue;const s=2+rng()*4;pebbles.push({p:[x,s*.3,z],s:[s,s*.6,s],r:[rng(),rng()*6,0],c:[0xb8a890,0x9aa8b0,0xd8c8b0][k%3]});}
 }
 instanced(cA,coralM,sandCoral.filter((_,k)=>k%2),root,'sand coral');instanced(cB,coralM,sandCoral.filter((_,k)=>!(k%2)),root,'sand coral b');
 const shellGeo=new T.SphereGeometry(1,12,6,0,Math.PI,0,Math.PI/2);
 instanced(shellGeo,mapped(null,0xffffff,{roughness:.45,side:T.DoubleSide}),shells,root,'shells');
 const star=merge(Array.from({length:5},(_,k)=>({g:new T.ConeGeometry(.28,1.1,5).rotateZ(-Math.PI/2).translate(.55,0,0).scale(1,.35,1),m:mat4([0,0,0],[0,k/5*TAU,0])})));
 instanced(star,mapped(null,0xffffff,{roughness:.7,flat:true}),stars,root,'starfish');
 instanced(new T.IcosahedronGeometry(1,0),mapped(null,0xffffff,{flat:true}),pebbles,root,'pebbles');
 // Kelp ribbons that sway with a vertex wave.
 const kelpGeo=new T.PlaneGeometry(1,1,1,10).translate(0,.5,0);
 const kelpM=mapped(tex.kelp(),0x8fae3c,{side:T.DoubleSide,alphaTest:.4,roughness:.7});
 const wave={value:0};
 kelpM.onBeforeCompile=sh=>{sh.uniforms.uTime=wave;sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.031+instanceMatrix[3].z*.027;transformed.x+=sin(uTime*1.1+ph+position.y*3.)*.35*position.y*position.y;transformed.z+=cos(uTime*.8+ph+position.y*2.)*.6*position.y;');};
 const kelp=[];
 for(let k=0;k<260;k++){
  const onBase=k<170,a=rng()*TAU;let p,h;
  if(onBase){const rr=R0+rng()*(RP-R0-20);p=[Math.sin(a)*rr,0,Math.cos(a)*rr];h=120+rng()*260;if(!A.clearGround(p[0],p[2],h,8))continue;}
  else{const y=rng()*700,q=surface(key,a,y),[cx,cz]=spine(key,y),rr=Math.hypot(q[0]-cx,q[2]-cz);h=80+rng()*160;if(rr+8>A.inner(y)-14)continue;p=[cx+Math.sin(a)*(rr+2),y,cz+Math.cos(a)*(rr+2)];
   // Kelp on the face must not climb past the tracks above it.
   if(A.inner(y+h)<rr+12)h=Math.max(40,h*.4);}
  kelp.push({p,s:[10+rng()*6,h,1],r:[0,rng()*6,0]});
 }
 instanced(kelpGeo,kelpM,kelp,root,'kelp');
 // Glass bubble tubes with brass collars and rising bubbles.
 const glass=new T.MeshStandardMaterial({color:0xd6fbff,transparent:true,opacity:.22,roughness:.05,metalness:.1,depthWrite:false,side:T.DoubleSide});
 const brass=new T.MeshStandardMaterial({color:0xd8a446,metalness:.8,roughness:.28});
 const tubes=[];
 for(const i of [1,3,5,7]){
  const a=A.clearAngle(i,i*47),y=cfg.stages[i].low+20,[cx,cz]=spine(key,y),q=surface(key,a,y),rr=Math.hypot(q[0]-cx,q[2]-cz)+14;
  if(rr+12>A.inner(y)-6)continue;
  const g=new T.Group();g.position.set(cx+Math.sin(a)*rr,y,cz+Math.cos(a)*rr);root.add(g);
  const tube=new T.Mesh(new T.CylinderGeometry(8,8,110,20,1,true),glass);tube.position.y=55;g.add(tube);
  for(const yy of [0,110]){const ring=new T.Mesh(new T.TorusGeometry(8.4,1.3,8,24),brass);ring.rotation.x=Math.PI/2;ring.position.y=yy;g.add(ring);const cap=new T.Mesh(new T.CylinderGeometry(9,9,2.4,20),brass);cap.position.y=yy+(yy?1.2:-1.2);g.add(cap);}
  tubes.push(g);
 }
 const bubbleMap=tex.halo();
 if(bubbleMap&&tubes.length){
  const N=40*tubes.length,P=new Float32Array(N*3);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));
  const pts=new T.Points(g,new T.PointsMaterial({map:bubbleMap,color:0xe8ffff,size:4,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));root.add(pts);
  atmosphere.push({i:-1,update(t){for(let n=0;n<N;n++){const tb=tubes[n%tubes.length].position,f=((n*.618+t*.12)%1);P[n*3]=tb.x+Math.sin(n*3.1+t)*4;P[n*3+1]=tb.y+f*108;P[n*3+2]=tb.z+Math.cos(n*2.3+t)*4;}g.attributes.position.needsUpdate=true;}});
 }
 // The sea surface: gentle animated waves; a cloud above; a glass tank seen only on the map.
 const end=cfg.stages.at(-1).end,top=end[1]+12;
 const seaU={uTime:{value:0},uR:{value:PLINTH.reef}};
 const seaM=new T.ShaderMaterial({uniforms:seaU,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`uniform float uTime;varying float vH;varying vec3 vW;void main(){vec3 p=position;float h=sin(p.x*.02+uTime*.9)*3.+cos(p.y*.025+uTime*.7)*3.+sin((p.x+p.y)*.05+uTime*1.6)*1.2;p.z+=h;vH=h;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float uR;varying float vH;varying vec3 vW;void main(){if(length(vW.xz)>uR)discard;vec3 c=mix(vec3(.10,.55,.70),vec3(.55,.95,.98),smoothstep(-4.,6.,vH));float foam=smoothstep(5.2,7.,vH);c=mix(c,vec3(1.),foam*.8);gl_FragColor=vec4(c,.62+foam*.3);\n#include <colorspace_fragment>\n}`});
 const sea=new T.Mesh(new T.PlaneGeometry(PLINTH.reef*2,PLINTH.reef*2,96,96),seaM);
 sea.rotation.x=-Math.PI/2;sea.position.set(0,top,0);root.add(sea);
 const cloudM=mapped(null,0xffffff,{roughness:1,emissive:0xffffff,emissiveIntensity:.25});
 const cloud=new T.Group();cloud.position.set(-PLINTH.reef*.35,top+170,-PLINTH.reef*.2);root.add(cloud);
 for(let k=0;k<9;k++){const b=new T.Mesh(new T.SphereGeometry(1,16,10),cloudM);const s=40+rng()*45;b.scale.set(s*1.3,s,s);b.position.set((k-4)*48+rng()*20,rng()*30,rng()*40);cloud.add(b);}
 // Open water cutaway: no cylindrical aquarium glass or decorative metal lip.
 atmosphere.push({i:-1,update(t,s){seaU.uTime.value=t;wave.value=t;cloud.visible=!s||s.index>=7;}});
 rimRocks(key,root,rng,A,porous,null);
}
