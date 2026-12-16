// The inhabitants: squirrel homes in the redwood bark, chalets on the
// mountainside and shell houses on the reef. Windows light up as the marble
// rolls past, the residents pop out to watch, and every home on a cleared
// level stays lit on the map, so the civilisation comes alive as you climb.
// Decoration only: nothing here collides with the marble.
import * as T from './vendor/three.module.min.js';
import {sample} from './trail.mjs';
import {spine,width} from './terrain.mjs';
import {BASE,STEP} from './campaign-data.mjs';

const geo={ball:new T.SphereGeometry(1,14,10),disc:new T.CylinderGeometry(1,1,1,18),box:new T.BoxGeometry(1,1,1),cone:new T.ConeGeometry(1,1,4),shell:new T.ConeGeometry(1,1,9),ring:new T.TorusGeometry(1,.18,6,18)};
const std=(c,r=.7)=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:true});
const STYLE={
 tree:{wall:0x8a4a2a,trim:0xd9a441,roof:0x5f8a3e,glow:0xffca58,body:0xb0602c,belly:0xf2d2a2},
 peak:{wall:0xf0e2c8,trim:0x743E28,roof:0x7a3a2a,glow:0xffd27a,body:0xffffff,belly:0x3a4658},
 reef:{wall:0xf6c8d8,trim:0xffe0a2,roof:0xe48aa8,glow:0x8ff8ff,body:0xffa64a,belly:0xffffff}
};
function part(kind,mat,p,s,g){const m=new T.Mesh(geo[kind],mat);m.position.set(...p);m.scale.set(...s);g.add(m);return m;}

function home(key,P,glass){
 const c=STYLE[key],g=new T.Group(),walls=std(c.wall),trim=std(c.trim,.4),roof=std(c.roof);
 if(key==='tree'){
  part('ball',walls,[0,0,0],[5,4.2,3],g);
  part('disc',std(0x2a1408),[0,-.6,2.6],[1.6,.4,1.6],g).rotation.x=Math.PI/2;
  part('ring',trim,[0,-.6,2.85],[1.7,1.7,1.7],g);
  for(const x of [-2.8,2.8]){part('disc',glass,[x,1.2,2.4],[.9,.3,.9],g).rotation.x=Math.PI/2;part('ring',trim,[x,1.2,2.6],[.95,.95,.95],g);}
  part('cone',roof,[0,4.2,0],[5.4,2.6,3.6],g);
 }else if(key==='peak'){
  part('box',walls,[0,0,0],[7,5,5],g);
  const r=part('cone',roof,[0,4.6,0],[5.9,3.6,4.6],g);r.rotation.y=Math.PI/4;
  part('cone',std(0xffffff),[0,5.8,0],[3.4,1.6,2.7],g).rotation.y=Math.PI/4;
  for(const x of [-1.9,1.9])part('box',glass,[x,.4,2.55],[1.3,1.5,.2],g);
  part('box',std(0x5a2e1c),[0,-1.2,2.55],[1.4,2.6,.2],g);
  part('box',std(0x6a6a72),[2.2,5.4,-.8],[1,3,1],g);
 }else{
  const sh=part('shell',walls,[0,2.2,0],[4.2,9,4.2],g);sh.rotation.y=.4;
  part('ring',trim,[0,-1.8,0],[4.2,4.2,4.2],g).rotation.x=Math.PI/2;
  part('disc',glass,[0,1,3.1],[1.1,.3,1.1],g).rotation.x=Math.PI/2;
  part('disc',glass,[1.4,4.2,2.2],[.7,.3,.7],g).rotation.x=Math.PI/2;
  part('ring',trim,[0,1,3.25],[1.15,1.15,1.15],g);
 }
 return g;
}
// A resident who pops out to watch the marble go by.
function resident(key){
 const c=STYLE[key],g=new T.Group(),body=std(c.body,.6),belly=std(c.belly,.6),eye=std(0x101010,.3);
 if(key==='tree'){
  part('ball',body,[0,1.4,0],[1.1,1.5,1],g);part('ball',belly,[0,1.2,.55],[.7,1,.5],g);
  part('ball',body,[0,3.1,.1],[.9,.85,.85],g);for(const x of [-.5,.5]){part('cone',body,[x,3.9,0],[.28,.6,.28],g);part('ball',eye,[x*.7,3.25,.8],[.14,.14,.14],g);}
  const tail=part('ball',body,[0,2.4,-1.3],[.9,2.2,.9],g);tail.rotation.x=-.5;
 }else if(key==='peak'){
  part('box',std(0xc04040,.6),[0,1.5,0],[1.4,2,1],g);part('ball',std(0xf2c8a0,.6),[0,3.1,0],[.75,.75,.75],g);
  part('cone',std(0x2a6a9a,.6),[0,3.9,0],[.8,1,.8],g);for(const x of [-.25,.25])part('ball',eye,[x,3.2,.66],[.11,.11,.11],g);
 }else{
  part('ball',body,[0,1.8,0],[1.6,1.1,.7],g);part('cone',body,[-2,1.8,0],[.9,1.2,.3],g).rotation.z=Math.PI/2;
  for(const x of [.4,.9])part('ball',x>.5?eye:belly,[1,2.1,.55],[.22,.22,.22],g);
 }
 return g;
}

export function buildLiving(key,cfg,S){
 const root=new T.Group();root.name='living';S.add(root);
 const homes=[];let puff=null;
 if(key==='peak'){puff=new T.MeshBasicMaterial({color:0xe9eef4,transparent:true,opacity:.5,depthWrite:false});}
 cfg.stages.forEach(st=>{
  const group=new T.Group();root.add(group);
  // Settle a few homes on the inner side of the track, out of the camera's line to the marble.
  const picks=st.paths.filter(p=>p.length<10).slice(0,6).filter((_,k)=>k%2===0||k===1).slice(0,4);
  picks.forEach((path,n)=>{
   const p=sample(path,.86),[cx,cz]=spine(key,p[1]);
   let dx=p[0]-cx,dz=p[2]-cz;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
   // Homes sit on the bark of the trunk, the mountain slope or the reef wall behind the track.
   const y=p[1]+4+(n%2)*6;
   const at=key==='tree'?(r=>[cx+dx*r,y,cz+dz*r])((31-1.68*Math.max(0,y-BASE)/STEP)*width(key,y)+3):[p[0]-dx*20,p[1]+3,p[2]-dz*20];
   const glass=new T.MeshStandardMaterial({color:0x2a2a30,emissive:STYLE[key].glow,emissiveIntensity:0,roughness:.3});
   const h=home(key,at,glass);h.position.set(...at);h.rotation.y=Math.atan2(dx,dz);h.scale.setScalar(key==='tree'?1.9:1.7);group.add(h);
   const who=resident(key);who.position.set(2.6,-2.2,3.2);who.visible=false;h.add(who);
   const smoke=puff?[0,1,2].map(i=>{const m=new T.Mesh(geo.ball,puff);m.position.set(2.2,7+i*2,-.8);h.add(m);return m;}):[];
   homes.push({stage:st.index,at,glass,who,smoke,lit:0,seen:0,phase:n*1.7+st.index});
  });
 });
 let done=()=>false;
 return {
  setProgress(fn){done=fn;},
  update(s,run,t,reduced){
   for(const h of homes){
    const near=s&&run&&h.stage===s.index&&Math.hypot(run.pos[0]-h.at[0],run.pos[1]-h.at[1],run.pos[2]-h.at[2])<(key==='tree'?110:90);
    if(near)h.seen=1;
    if(s&&run?.mode==='ready')h.seen=0;
    const want=s?(h.stage===s.index?h.seen:done(h.stage)?1:.15):done(h.stage)?1:0;
    h.lit+=(want-h.lit)*.06;h.glass.emissiveIntensity=1.6*h.lit;
    h.who.visible=h.lit>.35;
    if(h.who.visible){const bob=reduced?0:Math.abs(Math.sin(t*3+h.phase))*(near?1.2:.3);h.who.position.y=-2.2+bob;h.who.rotation.y=Math.sin(t*(near?4:.7)+h.phase)*.6;}
    h.smoke.forEach((m,i)=>{const k=((reduced?0:t*.35)+i/3+h.phase)%1;m.position.y=7+k*9;m.scale.setScalar(.8+k*1.8);m.visible=h.lit>.35;});
   }
  }
 };
}
