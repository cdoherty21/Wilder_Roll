import * as T from './vendor/three.module.min.js';
import {campaigns,polar,BASE,STEP} from './campaign-data.mjs';
import {sample,add} from './trail.mjs';
const V=p=>new T.Vector3(...p);
const shape={ico:new T.IcosahedronGeometry(1,1),chip:new T.IcosahedronGeometry(1,0),ball:new T.SphereGeometry(1,21,15),disc:new T.CylinderGeometry(1,1,1,32),cone:new T.ConeGeometry(1,1,7),box:new T.BoxGeometry(1,1,1)};
const m=(c,r=.75,met=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:met,flatShading:r>.53});
const glow=(c,e=.7)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.35});
const sheer=(c,a)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:a,depthWrite:false});
const kits={
 tree:{bark:[0x693522,0x965237,0xb36b42,0x85523d], foliage:[0x315b38,0x527343,0x768447,0x929654], stone:[0x575e47,0x6a764c,0x434e39], rail:0xe6bd72,trim:0x996338,plant:0x7eac5c,ground:0x657848,deep:0x322d21,gem:0xffc65f},
 peak:{bark:[0x61788e,0x465974,0x718b9c,0x596f88], foliage:[0x80a5b7,0x4d7580,0xc2e8f7,0xd9f6ff],stone:[0x6b8297,0x576680,0x8aabc2],rail:0xc2edf8,trim:0x689bb4,plant:0x99d2ec,ground:0xc9e6f1,deep:0x445a78,gem:0xffa66b},
 reef:{bark:[0x1f5965,0x327184,0x426f84,0x36708a], foliage:[0x52a893,0xd9739f,0xf2a47e,0x986cb5], stone:[0x456b82,0x4b8594,0x316a7e],rail:0xf6bada,trim:0x9675ac,plant:0x76d9b4,ground:0x4f9294,deep:0x194860,gem:0xffe0a2}
};
function obj(g,mat,p,w){const n=new T.Mesh(g,mat);n.position.copy(V(p));w.add(n);return n;}
function sc(kind,p,s,mat,w){let n=obj(shape[kind],mat,p,w);n.scale.set(...s);return n;}
function group(p,w){const o=new T.Group();o.position.copy(V(p));w.add(o);return o;}
function tube(points,r,mat,w,steps=20){const a=new T.CatmullRomCurve3(points.map(V));return obj(new T.TubeGeometry(a,steps,r,6,false),mat,[0,0,0],w);}
function rod(a,b,r1,r2,mat,w,sides=8){const A=V(a),B=V(b),d=B.clone().sub(A);const n=obj(new T.CylinderGeometry(r2,r1,d.length(),sides),mat,A.lerp(B,.5).toArray(),w);n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return n;}
function torus(p,r,t,mat,w,flat=false){const n=obj(new T.TorusGeometry(r,t,7,32),mat,p,w);if(flat)n.rotation.x=Math.PI/2;return n;}
function pin(p,tag,textColor,w){
 const c=document.createElement('canvas');c.width=256;c.height=84;let x=c.getContext('2d');
 x.beginPath();x.roundRect(3,3,250,64,22);x.moveTo(118,65);x.lineTo(138,65);x.lineTo(128,81);x.closePath();x.fillStyle='#0b2528';x.fill();x.lineWidth=4;x.strokeStyle=textColor;x.stroke();
 x.fillStyle=textColor;x.textAlign='center';x.textBaseline='middle';x.font='900 35px system-ui';x.fillText(tag,128,35);
 let s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true}));s.position.copy(V(add(p,[0,9,0])));s.scale.set(24,7.9,1);s.renderOrder=9;w.add(s);return s;
}
function batch(g){
 const map=new Map();
 for(const o of g.children){if(o.isMesh&&!o.material.transparent&&!o.userData.dynamic){(map.get(o.material)||map.set(o.material,[]).get(o.material)).push(o);}}
 for(const [m,arr] of map){
  if(arr.length<4)continue;const pp=[],nn=[];
  for(const o of arr){o.updateMatrix();const a=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();a.applyMatrix4(o.matrix);const p=a.attributes.position.array,n=a.attributes.normal.array;for(let j=0;j<p.length;j++){pp.push(p[j]);nn.push(n[j]);}a.dispose();g.remove(o);}
  const b=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pp,3)).setAttribute('normal',new T.Float32BufferAttribute(nn,3));b.computeBoundingSphere();g.add(new T.Mesh(b,m));
 }
}
export function buildBiome(key){
 const cfg=campaigns[key], K=kits[key], S=new T.Group(), stages=[], atmosphere=[], stageRoutes=new Map();
 let seed={tree:406,peak:821,reef:813}[key];const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rng()*a.length)], colors=ks=>ks.map(c=>m(c));
 const B=colors(K.bark), F=colors(K.foliage), rocks=colors(K.stone), rail=m(K.rail,.34,.12), trims=m(K.trim), green=m(K.plant), soil=m(K.ground), deep=m(K.deep), gold=glow(K.gem), good=glow(0xaef4ce,1.0), pale=sheer(cfg.accent,.31), snow=sheer(0xdffbff,.55), win=glow(0xc1ffac,1.25);
 const turf=new T.Group();S.add(turf);
 sc('disc',[0,-5,0],[101,12,91],soil,turf);sc('disc',[0,-13,0],[96,9,86],deep,turf);
 for(let j=0;j<34;j++){
  const a=j/34*360,p=polar(a,80+rng()*14,1.5+rng()*2);
  rock(p,5+rng()*4,pick(rocks),turf,1.2);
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
    const y=lo+13+rng()*47,r=33+rng()*17+(i<2?13:0),tip=polar(a,r,y+(i<2?-7:8));
    const origin=polar(a,r1-2,y-5);
    rod(origin,polar(a,r*.73,y+2),4.7,2.8,B[j%4],env);rod(polar(a,r*.73,y+2),tip,2.8,.55,B[(j+1)%4],env);
    if(i>=3||j%3===0){for(let n=0;n<(i>6?5:3);n++)rock(add(tip,[(rng()-.5)*12,rng()*7,(rng()-.5)*13]),5+rng()*7,pick(F),env,.48);}
    if(i<5)frond(add(tip,[0,2,0]),env,a+87,10,9,pick(F));
   }
   if(i===0){for(let j=0;j<9;j++){const a=j*40,mid=polar(a,50,20+rng()*7),tip=polar(a,81-rng()*12,4);rod(polar(a,21,lo+18),mid,8,5,pick(B),env);rod(mid,tip,5,.5,pick(B),env);}}
   for(let j=0;j<13;j++){
    const a=rng()*360,y=lo+4+rng()*51,p=polar(a,r0+rng()*6,y),cap=add(p,[0,2.5,0]);
    if((i+j)%3===0){rod(p,cap,1,.8,B[2],env);sc('ball',cap,[3.8,1.5,3.6],(j%2)?green:trims,env);}
    else frond(p,env,a,6+rng()*3,3+rng()*3,pick(F));
   }
   if(i===9){for(let j=0;j<17;j++)rock(polar(j*137.5,rng()*33,hi-9+rng()*9),4+rng()*11,pick(F),env,.56);}
  }
  if(key==='peak'){
   const radius=61-i*4.77, topR=61-(i+1)*4.77;
   rod([0,lo-2,0],[0,hi+1,0],radius*.78,topR*.78,i>6?F[2]:B[i%4],env,11);
   for(let j=0;j<9;j++){
    const a=j*40+i*8,y=lo+10+rng()*44,p=polar(a,radius*.55,y);
    const r=8+(10-i)*.95+rng()*4,n=rock(p,r,pick(rocks),env,1.22+rng()*.65);
    if(i>=3||j%4===0)rock(add(p,[.5,r*1.22,1]),r*.75,F[(j%2)+2],env,.4);
   }
   if(i<3){for(let j=0;j<15;j++){const a=j*53+i*20,r=38+rng()*26,y=lo+3+rng()*50,p=polar(a,r,y);shelf(add(p,[0,-1,0]),env,6);
     const h=6+rng()*7;rod(p,add(p,[0,h,0]),.9,.5,B[3],env);
     for(let n=0;n<3;n++)sc('cone',add(p,[0,3+n*h*.24,0]),[h*(.40-.055*n),h*.55,h*(.40-.055*n)],F[(i+n)%3],env);
   }}
   if(i>=2&&i<=4){
    const a=205,pts=[polar(a,46,hi),polar(a+12,50,lo+45),polar(a+8,58,lo+18),polar(a,54,lo)];
    tube(pts,4.8,sheer(0x92d8f9,.52),env,25);tube(pts.map(p=>add(p,[1.9,0,-2])),.87,snow,env,25);
   }
   if(i>=4){for(let j=0;j<11;j++){const a=j*54+i*17;const p=polar(a,Math.max(19,radius*.72)+rng()*12,lo+7+rng()*46);const c=sc('cone',p,[2.8,5+rng()*7,2.6],F[2+j%2],env);c.rotation.z=(rng()-.5)*1.4;}}
   if(i===9){sc('cone',[0,hi-4,0],[26,35,23],F[3],env);rod([8,hi-1,0],[8,hi+20,0],.82,.62,m(0xd2b792),env);sc('chip',[13,hi+16,0],[6,3.1,.7],gold,env);}
  }
  if(key==='reef'){
   for(let j=0;j<9;j++){
    const a=j*40+i*20,r=22+rng()*13,y=lo+9+rng()*44,p=polar(a,r,y);
    rock(p,9+rng()*5,pick(rocks),env,1.4);coral(add(p,[0,3,0]),env,8+rng()*6,9+rng()*15,F[(j+i)%4],j+i*7);
   }
   rod([0,lo-3,0],[0,hi+2,0],20-i*.7,20-(i+1)*.7,B[i%4],env,10);
   if(i>=3&&i<=5){for(let j=0;j<8;j++){const a=j*45+i*18,p=polar(a,43+rng()*8,lo+1);frond(p,env,a,11,40,F[0]);frond(add(p,[2,12,4]),env,a-55,7,23,green);}}
   if(i<3){for(let j=0;j<11;j++)coral(polar(j*67+rng()*5,39+rng()*12,lo+4+rng()*45),env,7,11,pick(F),j);}
   if(i>6){
    for(let j=0;j<5;j++){const g=group([0,lo+12+j*9,0],env);sc('ball',[0,0,0],[4.1,1.65,1.25],F[(j+i)%4],g);sc('chip',[-3,0,0],[2.3,1.67,.6],pick(F),g);sc('ball',[2.5,.4,1],[.38,.38,.38],deep,g);
     atmosphere.push({i,update(t){const a=t*.35+j*.4+i;g.position.set(Math.sin(a)*55,lo+11+j*10+Math.sin(t*2+j)*2.1,Math.cos(a)*45);g.rotation.y=-a;}});
    }
   }
   if(i===9){const sheen=torus([0,hi-2,0],75,1.1,surf,env,true);sc('disc',[0,hi-2,0],[74,.35,74],surf,env);atmosphere.push({i,update(t){sheen.scale.setScalar(1+Math.sin(t*1.9)*.014);}});}
  }
  batch(env);
 }
 const overview=new T.Group();S.add(overview);
 const mins=cfg.stages.map(s=>s.start);
 tube([...mins,cfg.stages.at(-1).end].map(([x,y,z])=>[x*.94,y,z*.94]),.83,sheer(cfg.accent,.50),overview,104);
 for(let i=0;i<10;i++)sc('ball',mins[i],[2.8,2.8,2.8],gold,overview);
 sc('ball',cfg.stages.at(-1).end,[3.8,3.8,3.8],win,overview);
 function path(p,layer,part){
  const pts=Array.from({length:30},(_,j)=>{
   const t=j/29,A=sample(p,t),a=sample(p,t-.012),b=sample(p,t+.012);
   const x=b[2]-a[2],z=a[0]-b[0],l=Math.hypot(x,z)||1;
   return {A,d:[x/l*1.70,0,z/l*1.70]};
  });
  for(const k of [-1,1])tube(pts.map(({A,d})=>add(add(A,d,k),[0,-1.54,0])),.58,rail,layer,38);
  tube(pts.map(({A})=>add(A,[0,-2.1,0])),.69,trims,layer,38);
  for(let j=4;j<pts.length-1;j+=8){const {A,d}=pts[j];rod(add(add(A,d,-1.35),[0,-2.15,0]),add(add(A,d,1.35),[0,-2.15,0]),.52,.52,trims,layer,6);
   const inn=[A[0]*.77,A[1]-5,A[2]*.77];rod(add(A,[0,-2.1,0]),inn,.44,.72,trims,layer,7);
  }
 }
 function makeGate(g,i,s,layer){
  const at=s.paths[i].at(-1),pivot=group(add(at,[0,-1.8,0]),layer),to=s.exits[i];
  const target=torus(add(to,[0,0,0]),3.5,.34,pale,layer);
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
  if(g.type==='hold'){tube([add(at,[0,0,-.9]),add(to,[0,0,-.9])],.22,pale,layer,10);}
  else{const points=Array.from({length:9},(_,j)=>{const t=j/8;return at.map((x,k)=>x+(to[k]-x)*t+(k===1?Math.sin(t*Math.PI)*4:0));});tube(points,.2,pale,layer,13);}
  return {at,to,pivot,target};
 }
 function routeFor(s){
  if(stageRoutes.has(s.id))return stageRoutes.get(s.id);
  const route=new T.Group(),base=new T.Group();S.add(route);route.add(base);
  s.paths.forEach((p,i)=>path(p,base,i));
  const stop=s.end,depart=s.start;
  sc('disc',add(depart,[0,-2.1,0]),[4.1,1.6,4.1],trims,base);
  torus(add(depart,[0,-.5,0]),3.5,.44,good,base,true);
  sc('disc',add(stop,[0,-2.05,0]),[4.8,1.9,4.8],trims,base);
  const fin=torus(add(stop,[0,-.65,0]),4.15,.5,win,base,true);fin.userData.dynamic=true;
  pin(depart,'START','#b5fcd8',route);pin(stop,'FINISH','#ffd78a',route);
  const marble=sc('ball',depart,[1.9,1.9,1.9],gold,route);
  torus([0,0,0],.92,.055,m(0xffe8c1),marble).rotation.y=.64;
  const cue=torus(depart,3.35,.42,good,route);cue.visible=false;
  const gates=s.gates.map((g,i)=>makeGate(g,i,s,route));
  batch(base);
  const out={route,base,fin,marble,cue,gates};stageRoutes.set(s.id,out);return out;
 }
 function activate(s){
  overview.visible=!s;
  for(let i=0;i<stages.length;i++)stages[i].visible=true;
  for(const r of stageRoutes.values())r.route.visible=false;
  if(s){const r=routeFor(s);r.route.visible=true;return r;}
 }
 function update(s,run,r,t,camera){
  for(const o of atmosphere)if(!s||Math.abs(o.i-s.index)<=1)o.update(t);
  if(!run||!r)return;
  r.marble.position.copy(V(run.pos));r.marble.rotation.set(t*2.8,t*1.57,run.pos[0]*.35);
  r.fin.scale.setScalar(run.mode==='won'?1+.13*Math.sin(t*9):1);
  r.gates.forEach(({at,pivot,target},i)=>{
   const active=run.mode==='gate'&&run.segment===i,phase=active?run.phase:0,g=s.gates[i];
   const fired=run.action?.gate===i?Math.max(0,1-run.action.age*2.7):0;
   if(g.type==='hold')pivot.position.copy(V(add(add(at,g.delta,active?phase:fired*(run.action?.value||0)),[0,-1.8,0])));
   else pivot.rotation.z=active?.46*Math.sin(phase*Math.PI*2):.85*fired;
   if(pivot.userData.clam)pivot.userData.clam.rotation.x=active?1.05*Math.max(0,Math.cos((phase-.48)*6.28)):0;
   target.visible=active;target.quaternion.copy(camera.quaternion);
  });
  r.cue.visible=run.mode==='gate';
  if(r.cue.visible){r.cue.material=run.window?good:pale;r.cue.position.copy(V(add(run.pos,[0,.85,0])));r.cue.quaternion.copy(camera.quaternion);}
 }
 return {S,activate,update};
}
