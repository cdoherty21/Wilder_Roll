// Set dressing toward the reference dioramas: warm lanterns along the tracks,
// a glowing brass cradle at each start, a lit crown at each biome's finish,
// glowing hollows in the redwood, waterfalls and a summit bell on the mountain,
// and a sea surface, light shafts, jellyfish, kelp and bubble columns on the reef.
// Purely visual: no collision, nothing the marble touches.
import * as T from './vendor/three.module.min.js';
import {surface,spine,radius,bearing} from './terrain.mjs';
import {polar} from './campaign-data.mjs';
import {sample,add} from './trail.mjs';

const V=p=>new T.Vector3(...p);
function mesh(g,mat,p,s,parent){const n=new T.Mesh(g,mat);n.position.copy(V(p));if(s)n.scale.set(...s);parent.add(n);return n;}
const G={ball:new T.SphereGeometry(1,14,10),rod:new T.CylinderGeometry(1,1,1,8),cone:new T.ConeGeometry(1,1,10),box:new T.BoxGeometry(1,1,1),chip:new T.IcosahedronGeometry(1,0)};
function rod(a,b,r,mat,parent){const A=V(a),B=V(b),d=B.clone().sub(A),l=d.length();const n=mesh(G.rod,mat,A.clone().lerp(B,.5).toArray(),[r,l,r],parent);n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return n;}
const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.5,...o});
const lit=(c,e=1.2)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.4});
function flowTexture(rgb){
 if(typeof document==='undefined')return new T.Texture();
 const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');
 x.fillStyle=`rgba(${rgb},.55)`;x.fillRect(0,0,64,256);
 for(let i=0;i<70;i++){x.fillStyle=`rgba(255,255,255,${.25+Math.random()*.6})`;x.fillRect(Math.random()*64,Math.random()*256,1+Math.random()*2.5,12+Math.random()*50);}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}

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
    if(key!=='reef')mesh(G.cone,brass,add(top,[0,4.2,0]),[2.3,1.8,2.3],lanterns);
   }
  });
 });
 // Start: a brass cradle with a glowing floor, like the references' golden start cup.
 const start=cfg.stages[0].start;
 const cradle=new T.Group();cradle.position.copy(V(add(start,[0,-2.6,0])));root.add(cradle);
 mesh(new T.TorusGeometry(5.2,.7,8,28),brass,[0,.4,0],null,cradle).rotation.x=Math.PI/2;
 mesh(new T.CylinderGeometry(4.8,5.4,.6,24),lit(0xffcf73,.9),[0,0,0],null,cradle);
 for(let k=0;k<6;k++){const a=k/6*Math.PI*2;rod([Math.cos(a)*5.2,.4,Math.sin(a)*5.2],[Math.cos(a)*6.3,-2.2,Math.sin(a)*6.3],.35,brass,cradle);}
 // Finish crown at the top of the biome, with the one extra light of the dressing.
 const end=cfg.stages.at(-1).end;
 const crown=new T.Group();crown.position.copy(V(end));root.add(crown);
 const glowOrb=mesh(G.ball,lit(0xffd27a,2.2),[0,9,0],[2.4,2.4,2.4],crown);
 const light=new T.PointLight(0xffc26a,2.2,180,1.4);light.position.set(0,10,0);crown.add(light);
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
 if(key==='tree'){
  // Glowing hollows in the trunk: amber windows with a dark bark lip.
  const amber=lit(0xffa64a,1.6),lip=std(0x3b2414,{roughness:.9});
  for(let i=0;i<9;i++){
   const s=cfg.stages[i],a=clearAngle(i,i*97+30),y=s.low+55+rng()*40,r=31-(i+.5)*1.68;
   const p=polar(a*180/Math.PI,r+.6,y),q=polar(a*180/Math.PI,r+3,y);
   const w=mesh(G.ball,amber,p,[4.2,8,1.2],root);w.lookAt(V([0,y,0]));
   const rim=mesh(new T.TorusGeometry(1,.22,6,20),lip,q,[5,9,1],root);rim.lookAt(V([0,y,0]));
   if(i%3===1){const sh=mesh(G.ball,lit(0xffd08a,1.3),polar(a*180/Math.PI,r+1.5,y-7),[1.4,.5,1.4],root);void sh;}
  }
  // Pinecones hanging from the boughs.
  const cone=std(0x6a3f1f,{roughness:.85});
  for(let i=2;i<10;i++)for(let k=0;k<3;k++){const a=rng()*360,p=polar(a,40+rng()*30,cfg.stages[i].low+90+rng()*20);mesh(G.chip,cone,p,[1.6,2.6,1.6],root);}
 }
 if(key==='peak'){
  // Cascades down the mountain face, each ending in a foam pool.
  const tex=flowTexture('86,214,230');
  const water=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide});
  const foam=new T.MeshBasicMaterial({color:0xeaffff,transparent:true,opacity:.7,depthWrite:false});
  for(const [i,seed,h] of [[0,40,70],[1,200,90],[3,120,80],[5,300,100],[7,60,70]]){
   const s=cfg.stages[i],a=clearAngle(i,seed),y=s.low+STEPS(s)*.6;
   const top=surface(key,a,y+h/2),bot=surface(key,a,y-h/2),out=[Math.sin(a),0,Math.cos(a)];
   const mid=add(add(top,bot,1).map(v=>v/2),out,6);
   const sheet=mesh(new T.PlaneGeometry(16,Math.hypot(top[1]-bot[1],Math.hypot(top[0]-bot[0],top[2]-bot[2]))+6),water,mid,null,root);
   sheet.lookAt(V(add(mid,out,10)));
   const pool=mesh(G.ball,foam,add(add(bot,out,8),[0,-2,0]),[13,2.2,9],root);pool.lookAt(V(add(pool.position.toArray(),out,1)));
  }
  atmosphere.push({i:-1,update(t){tex.offset.y=(t*1.2)%1;}});
  // A water wheel turning in the creek at the foot of the mountain.
  const a=clearAngle(0,250),p=surface(key,a,cfg.stages[0].low+18),out=[Math.sin(a),0,Math.cos(a)];
  const wheel=new T.Group();wheel.position.copy(V(add(p,out,10)));wheel.lookAt(V(add(wheel.position.toArray(),[out[2],0,-out[0]],1)));root.add(wheel);
  mesh(new T.TorusGeometry(11,1.1,6,24),wood,[0,0,0],null,wheel);
  for(let k=0;k<8;k++){const b=k/8*Math.PI*2;const pad=mesh(G.box,wood,[Math.cos(b)*11,Math.sin(b)*11,0],[4.5,1,4],wheel);pad.rotation.z=b;rod([0,0,0],[Math.cos(b)*11,Math.sin(b)*11,0],.5,wood,wheel);}
  atmosphere.push({i:0,update(t){wheel.rotateZ(.01);}});
 }
 if(key==='reef'){
  const [cx,cz]=spine(key,end[1]),top=end[1]+12;
  // The sea surface (seen from below while playing, from above on the map) with a foam rim.
  const sea=mesh(new T.CircleGeometry(radius(key,end[1])+900,64),new T.MeshStandardMaterial({color:0x9ae9f2,transparent:true,opacity:.24,roughness:.1,side:T.DoubleSide,depthWrite:false}),[cx,top,cz],null,root);
  sea.rotation.x=-Math.PI/2;
  for(let n=0;n<3;n++)mesh(new T.TorusGeometry(radius(key,end[1])*(.55+n*.32),1.4,6,72),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false}),[cx,top+.5,cz],null,root).rotation.x=Math.PI/2;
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
   for(let n=0;n<6;n++){const b=n/6*Math.PI*2;rod([Math.cos(b)*4,0,Math.sin(b)*4],[Math.cos(b)*3,-16-n%3*4,Math.sin(b)*3],.18,bell,jelly);}
   atmosphere.push({i,update(t){jelly.position.y=base[1]+6*Math.sin(t*.8+k);jelly.scale.y=1+.12*Math.sin(t*2.4+k);}});
  }
  // Tall kelp swaying around the sand at the foot of the reef.
  const kelp=std(0x8fae3c,{roughness:.6});
  for(let k=0;k<14;k++){
   const a=k*25.7+rng()*10,p=surface(key,a*Math.PI/180,cfg.stages[0].low-6),h=120+rng()*140;
   const g=new T.Group();g.position.copy(V(add(p,[Math.sin(a*Math.PI/180)*40,0,Math.cos(a*Math.PI/180)*40])));root.add(g);
   for(let n=0;n<10;n++){const leaf=mesh(G.chip,kelp,[Math.sin(n)*3,n*h/10,0],[2.4,h/14,.6],g);leaf.rotation.z=.3*Math.sin(n);}
   atmosphere.push({i:0,update(t){g.rotation.z=.08*Math.sin(t*.9+k);g.rotation.x=.06*Math.sin(t*.7+k*2);}});
  }
  // Shells and starfish on the sand by the start.
  const shell=std(0xf4d2b4,{roughness:.45}),star=std(0xf2875a,{roughness:.6});
  for(let k=0;k<7;k++){const p=add(start,[Math.sin(k*2.1)*(16+k*3),-4,Math.cos(k*2.1)*(16+k*3)]);
   if(k%2){const s=mesh(new T.ConeGeometry(3.4,5,9),shell,p,null,root);s.rotation.x=1.2;s.rotation.y=k;}
   else for(let n=0;n<5;n++){const b=n/5*Math.PI*2;const arm=mesh(G.box,star,add(p,[Math.cos(b)*1.8,0,Math.sin(b)*1.8]),[3.6,.7,1.1],root);arm.rotation.y=-b;}}
 }
 return root;
}
const STEPS=s=>s.high-s.low;
