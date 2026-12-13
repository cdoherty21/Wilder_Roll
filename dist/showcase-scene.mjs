// Three.js visuals for the showcase mechanisms (see showcase.mjs for the logic).
// Everything is real geometry in the level: the fern, basket, cord, pulleys and
// root bridge; the hollow bough and its clue; the reef bubble, shelves and
// urchin spines; the ice bridge, its braces, strain gauge, wind flags and snow.
import * as T from './vendor/three.module.min.js';
import {frameFor,chainGeometry,bubbleGeometry,braceGeometry,createShowcase,showcaseType} from './showcase.mjs';

const V=p=>new T.Vector3(...p);
const mat=(c,r=.7,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:r>.53,...o});
const glowMat=(c,e=.9)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.4});
const clear=(c,a)=>new T.MeshStandardMaterial({color:c,transparent:true,opacity:a,roughness:.15,depthWrite:false});
const G={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(1,18,12),rod:new T.CylinderGeometry(1,1,1,8),cone:new T.ConeGeometry(1,1,7),chip:new T.IcosahedronGeometry(1,0)};
function mesh(g,m,p,s,parent){const n=new T.Mesh(g,m);n.position.set(...p);if(s)n.scale.set(...s);parent.add(n);return n;}
// Place a unit cylinder between two points (local to its parent).
function stretch(n,a,b,r){const A=V(a),B=V(b),d=B.clone().sub(A),l=d.length()||1e-3;n.position.copy(A.lerp(B,.5));n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.divideScalar(l));n.scale.set(r,l,r);return n;}
function tube(points,r,m,parent,steps=40){const c=new T.CatmullRomCurve3(points.map(V));const n=new T.Mesh(new T.TubeGeometry(c,steps,r,7,false),m);parent.add(n);return n;}
function local(f,p){const d=[p[0]-f.G[0],p[1]-f.G[1],p[2]-f.G[2]];return [d[0]*f.u[0]+d[2]*f.u[2],d[1],d[0]*f.w[0]+d[2]*f.w[2]];}
// A group whose local axes are the showcase frame: x along the transfer, y up, z outward.
function frameGroup(f,parent){
 const g=new T.Group();g.matrixAutoUpdate=false;
 g.matrix.makeBasis(V(f.u),new T.Vector3(0,1,0),V(f.w)).setPosition(V(f.G));parent.add(g);return g;
}
function glyph(draw,size=128){
 const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');draw(x,size);
 return new T.CanvasTexture(c);
}

export function buildShowcase(stage,parent,kit){
 const type=showcaseType(stage);if(!type)return null;
 const f=frameFor(stage),L=frameGroup(f,parent),W=new T.Group();parent.add(W);
 const s={type,frame:f,L,W,stage};
 if(type==='chain')chainScene(s,kit);
 else if(type==='bubble')bubbleScene(s,kit);
 else braceScene(s,kit);
 return s;
}

// ------------------------------------------------------------------ REDWOOD
function chainScene(s,kit){
 const {frame:f,L,W}=s,geo=chainGeometry(f),{D,H}=f;s.geo=geo;
 const bark=mat(0x7a4a2c,.8),dark=mat(0x4b2c1b,.85),rope=mat(0xe8d3a2,.6),leaf=mat(kit.plant,.6),brass=mat(kit.rail,.35,{metalness:.2});
 // Fern launcher: a curled frond cup that is pulled back while held.
 const fern=new T.Group();fern.position.set(0,-2.4,0);L.add(fern);s.fern=fern;
 const arm=new T.Group();fern.add(arm);s.fernArm=arm;
 mesh(G.rod,dark,[-3,2,0],[.5,7,.5],arm).rotation.z=.9;
 for(let j=0;j<8;j++){const k=j%2?1:-1;const n=mesh(G.chip,leaf,[-1-j*.7,.6+j*.55,k*1.3],[2.3-j*.15,.38,1],arm);n.rotation.y=k*.55;n.rotation.z=.5;}
 mesh(G.ball,leaf,[0,.2,0],[2.8,.7,2.6],arm);
 // Aim chevrons on the ground show which target the fern is pointed at.
 s.aim=new T.Group();s.aim.position.set(0,-2.6,0);L.add(s.aim);
 for(let j=0;j<3;j++)mesh(G.cone,glowMat(0xffd27a,.6),[4+j*3,0,0],[1,2,1],s.aim).rotation.z=-Math.PI/2;
 // Pinecone basket on a cord.
 const basket=new T.Group();L.add(basket);s.basket=basket;
 const cup=new T.Mesh(new T.CylinderGeometry(geo.rb,geo.rb*.7,geo.rb*1.2,14,1,true),mat(0x8b5a2b,.7,{side:T.DoubleSide}));cup.position.y=-geo.rb*.4;basket.add(cup);
 for(let j=0;j<14;j++){const a=j/14*Math.PI*2,n=mesh(G.chip,mat(0x6e4321,.8),[Math.cos(a)*geo.rb*.95,-geo.rb*.4+(j%2)*1.2,Math.sin(a)*geo.rb*.95],[1.3,1.9,.8],basket);n.rotation.y=-a;}
 const rim=new T.Mesh(new T.TorusGeometry(geo.rb,.45,6,24),brass);rim.rotation.x=Math.PI/2;rim.position.y=geo.rb*.2;basket.add(rim);s.rim=rim;
 s.hang=mesh(G.rod,rope,[0,0,0],[.35,1,.35],L);
 // Pulleys and the cord to the bridge tip.
 for(const p of geo.pulley){const w=new T.Mesh(new T.TorusGeometry(2.2,.6,6,16),brass);w.position.set(...p);L.add(w);mesh(G.rod,dark,[p[0],p[1]+4,0],[.5,8,.5],L);}
 const beam=mesh(G.rod,dark,[0,0,0],[1,1,1],L);stretch(beam,[geo.pulley[0][0],geo.pulley[0][1]+8,0],[geo.pulley[1][0],geo.pulley[1][1]+8,0],.6);
 s.cordA=mesh(G.rod,rope,[0,0,0],[.35,1,.35],L);s.cordB=mesh(G.rod,rope,[0,0,0],[.35,1,.35],L);
 // Chute from the lowered basket to the bridge hinge.
 const chute=mesh(G.box,bark,[0,0,0],[1,1,1],L);
 {const a=[geo.basket[0],geo.basketLow[1]+.01*D-geo.rb*.6,0],b=[geo.pivot[0],geo.pivot[1]-1.6,0],d=[b[0]-a[0],b[1]-a[1]];
  chute.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,0);chute.scale.set(Math.hypot(...d),.8,4.5);chute.rotation.z=Math.atan2(d[1],d[0]);}
 // Root bridge, hinged at its near end.
 const hinge=new T.Group();hinge.position.set(geo.pivot[0],geo.pivot[1]-1.6,0);L.add(hinge);s.hinge=hinge;
 mesh(G.box,bark,[geo.bridgeLen/2,0,0],[geo.bridgeLen,1.1,5.2],hinge);
 for(const z of [-2.6,2.6])mesh(G.box,dark,[geo.bridgeLen/2,.9,z],[geo.bridgeLen,.7,.6],hinge);
 for(let j=1;j<6;j++)mesh(G.rod,dark,[geo.bridgeLen*j/6,-.4,0],[.5,5.6,.5],hinge).rotation.x=Math.PI/2;
 mesh(G.ball,brass,[0,0,0],[1.4,1.4,1.4],hinge);
 // Rope railings on posts, like a little rope bridge.
 for(const z of [-3,3]){for(let j=0;j<=4;j++)mesh(G.rod,dark,[geo.bridgeLen*j/4,2.6,z],[.35,4.4,.35],hinge);
  mesh(G.rod,rope,[geo.bridgeLen/2,4.6,z],[.22,geo.bridgeLen,.22],hinge).rotation.z=Math.PI/2;}
 // Last flight, drawn as dots so a miss shows where the marble went.
 s.trail=[];const dot=new T.MeshBasicMaterial({color:0xfff1c4,transparent:true,opacity:.8,depthWrite:false});
 for(let j=0;j<28;j++){const n=mesh(G.ball,dot.clone(),[0,0,0],[.55,.55,.55],W);n.visible=false;s.trail.push(n);}
 // Secret: a hollow bough behind the fern. Its split glows faintly; the clue is
 // carved on the side that faces away from the default camera.
 const hollowL=geo.hollow.map(p=>local(f,p));s.hollowL=hollowL;
 tube(hollowL,3.4,mat(0x5a3520,.85,{transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}),L,60);
 tube(hollowL.map(p=>[p[0],p[1]-2.6,p[2]]),1.2,dark,L,60);
 const mouth=new T.Mesh(new T.TorusGeometry(geo.rh+1.9,.5,6,20),glowMat(0xffb35c,.45));mouth.position.set(...geo.hollowIn);
 L.add(mouth);mouth.lookAt(new T.Vector3(...f.G));s.mouth=mouth;
 const clueTex=glyph((x,n)=>{x.clearRect(0,0,n,n);x.strokeStyle='#ffd07a';x.lineWidth=7;x.lineCap='round';x.beginPath();
  for(let a=0;a<12;a+=.1){const r=4+a*4.4;x.lineTo(n/2+Math.cos(a)*r,n/2+Math.sin(a)*r);}x.stroke();
  x.beginPath();x.moveTo(n*.2,n*.88);x.lineTo(n*.8,n*.88);x.lineTo(n*.7,n*.8);x.moveTo(n*.8,n*.88);x.lineTo(n*.7,n*.96);x.stroke();});
 const clue=new T.Mesh(new T.CircleGeometry(7,32),new T.MeshBasicMaterial({map:clueTex,transparent:true,side:T.FrontSide,depthWrite:false}));
 clue.position.copy(V(geo.clue));clue.lookAt(V(geo.clue).add(V(geo.clueNormal)));W.add(clue);s.clue=clue;
 const knot=new T.Mesh(G.ball,mat(0x4b2c1b,.9));knot.position.copy(V(geo.clue)).add(V(geo.clueNormal).multiplyScalar(-2.2));knot.scale.set(7.5,8,7.5);W.add(knot);
}
function chainUpdate(s,c,t){
 const geo=s.geo,{D}=s.frame;
 const st=c?.state||'aim',bend=c?.bend||0;
 s.fernArm.rotation.z=bend*.75;
 const hollow=c?.route==='hollow';
 const yaw=hollow?Math.atan2(-geo.hollowIn[2],geo.hollowIn[0]):0;
 s.fern.rotation.y+=(yaw-s.fern.rotation.y)*.15;s.aim.rotation.y=s.fern.rotation.y;
 s.aim.visible=st==='aim';s.aim.children.forEach((n,j)=>n.material.emissiveIntensity=.3+.6*Math.max(0,Math.sin(t*5-j)));
 s.mouth.material.emissiveIntensity=hollow?.9+.4*Math.sin(t*6):.35;
 const by=c?c.basketY:geo.basket[1];
 s.basket.position.set(geo.basket[0],by,0);
 s.basket.rotation.z=st==='tip'?-.9:0;
 const top=[geo.basket[0],by+geo.rb*.3,0];
 stretch(s.hang,top,geo.pulley[0],.35);
 const th=c?c.theta:-Math.PI/2,tip=[geo.pivot[0]+Math.cos(th)*geo.bridgeLen,geo.pivot[1]-1.6+Math.sin(th)*geo.bridgeLen,0];
 s.hinge.rotation.z=th;
 stretch(s.cordA,geo.pulley[0],geo.pulley[1],.35);stretch(s.cordB,geo.pulley[1],tip,.35);
 s.rim.material.emissive?.setHex(st==='basket'||st==='dropping'?0x664411:0);
 // Flight trail.
 if(c){
  if(st==='flight'){if(!s.flying){s.flying=true;s.trailN=0;s.trail.forEach(d=>{d.visible=false;d.material.color.setHex(0xfff1c4);});}
   if((s.tick=(s.tick||0)+1)%3===0&&s.trailN<s.trail.length){const d=s.trail[s.trailN++];d.position.copy(V(c.pos));d.visible=true;}}
  else if(s.flying){s.flying=false;const col=st==='miss'?0xff6b5a:0x9cf5b4;s.trail.forEach(d=>d.material.color.setHex(col));s.trailAt=t;}
  if(s.trailAt!=null){const a=Math.max(0,1-(t-s.trailAt)/3.2);s.trail.forEach(d=>d.material.opacity=.85*a);}
 }
 void D;
}

// ------------------------------------------------------------------ REEF
// Which shelf each release height leads to, found by running the real controller.
export function bubbleBands(stage){
 const out=[];
 for(let hold=.2;hold<=4.6;hold+=.05){
  const c=createShowcase(stage);c.press();for(let t=0;t<hold&&c.state==='rising';t+=1/60)c.tick(1/60);
  if(c.state!=='rising'){out.push({y:c.y,res:'spines'});continue;}
  const y=c.y;c.release();for(let i=0;i<900&&!c.result&&!c.retries&&c.state!=='landed';i++)c.tick(1/60);
  out.push({y,res:c.landed||(c.retries?'sand':'sand')});
 }
 return out;
}
function bubbleScene(s,kit){
 const {frame:f,L,W}=s,geo=bubbleGeometry(f),{D,H}=f;s.geo=geo;
 const shelfMat={low:mat(0xff8fa8,.6),high:mat(0xffd27a,.5)};
 for(const sh of geo.shelves){
  mesh(G.box,shelfMat[sh.name],[(sh.x0+sh.x1)/2,sh.y-1.2,0],[sh.x1-sh.x0,2,9],L);
  for(let j=0;j<6;j++)mesh(G.chip,shelfMat[sh.name],[sh.x0+(sh.x1-sh.x0)*j/5,sh.y-2.4,(j%2?3:-3)],[2.2,1.6,2.2],L);
 }
 tube(geo.lowRoute.map(p=>local(f,p)),.7,mat(kit.rail,.35),L,50);
 tube(geo.highRoute.map(p=>local(f,p)),.7,glowMat(0xffd27a,.5),L,20);
 // Kelp current alongside the slow route.
 s.kelp=[];for(let j=0;j<5;j++){const g=new T.Group(),p=local(f,geo.lowRoute[Math.min(geo.lowRoute.length-1,j)]);g.position.set(p[0]+3,p[1]-6,p[2]-4);L.add(g);
  for(let k=0;k<4;k++)mesh(G.chip,mat(0x4fb58f,.6),[0,k*3,0],[1.2,2.4,.5],g);s.kelp.push(g);}
 // Urchin spines overhead: rise too far and the bubble bursts.
 const urchin=mat(0x3b2a52,.8);
 mesh(G.box,mat(0x456b82,.8),[.14*D,geo.spines+3.5,0],[.42*D,3,10],L);
 for(let j=0;j<14;j++)mesh(G.cone,urchin,[-.04*D+j*.03*D,geo.spines+.6,(j%3-1)*3],[.8,4.4,.8],L).rotation.x=Math.PI;
 // Release-height gauge: coloured by what each pop height leads to (computed from the real controller).
 const post=new T.Group();post.position.set(-.09*D,0,2);L.add(post);s.post=post;
 const bands=bubbleBands(s.stage||null);s.bands=bands;
 const col={low:0xff8fa8,high:0xffd27a,sand:0x7d8f98,spines:0xff4b4b};
 for(let j=1;j<bands.length;j++){const a=bands[j-1],b=bands[j];if(b.y<=a.y)continue;mesh(G.box,glowMat(col[a.res],.55),[0,(a.y+b.y)/2,0],[1.3,b.y-a.y+.05,1.3],post);}
 s.marker=mesh(G.box,new T.MeshBasicMaterial({color:0xffffff}),[0,0,0],[3.4,.45,1.6],post);
 // A glass column with brass bands around the rising bubble.
 const brassBand=mat(0xd9a441,.32,{metalness:.55});
 const glass=new T.Mesh(new T.CylinderGeometry(7.5,7.5,geo.spines+2,20,1,true),clear(0xd8ffff,.16));glass.position.set(.05*D,geo.spines/2,0);L.add(glass);
 for(const y of [0,geo.spines*.5,geo.spines+1]){const band=new T.Mesh(new T.TorusGeometry(7.7,.6,6,24),brassBand);band.rotation.x=Math.PI/2;band.position.set(.05*D,y,0);L.add(band);}
 s.rising=[];for(let j=0;j<10;j++){const b=mesh(G.ball,clear(0xeaffff,.45),[.05*D+Math.sin(j*2.3)*4,0,Math.cos(j*1.7)*4],[.9,.9,.9],L);s.rising.push(b);}
 s.bubble=mesh(G.ball,clear(0xbaffff,.33),[0,0,0],[1,1,1],W);
 s.ring=new T.Mesh(new T.TorusGeometry(1,.06,6,24),new T.MeshBasicMaterial({color:0xe8ffff,transparent:true,opacity:.6}));W.add(s.ring);
}
function bubbleUpdate(s,c,t,camera){
 const r=c?1.9+c.bubble*4.2:0;
 s.bubble.visible=s.ring.visible=!!c&&c.bubble>.02;
 if(c){s.bubble.position.copy(V(c.pos));s.bubble.scale.setScalar(r);s.ring.position.copy(V(c.pos));s.ring.scale.setScalar(r*1.02);if(camera)s.ring.lookAt(camera.position);}
 s.marker.position.y=c&&['rising','falling','landed'].includes(c.state)?(c.state==='rising'?c.y:c.popAt??c.y):-999;
 s.marker.visible=s.marker.position.y>-900;
 s.kelp.forEach((g,j)=>g.rotation.z=.25*Math.sin(t*1.3+j));
 const top=s.geo.spines;s.rising.forEach((b,j)=>{b.position.y=((t*9+j*top/10)%top);});
}

// ------------------------------------------------------------------ ALPINE
function braceScene(s,kit){
 const {frame:f,L,W}=s,geo=braceGeometry(f),{D,H}=f;s.geo=geo;
 const a=geo.startL,b=geo.endL,len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const deck=new T.Group();deck.position.set(...a);deck.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);L.add(deck);
 const roll=new T.Group();roll.position.y=-2.2;deck.add(roll);s.roll=roll;
 s.ice=new T.MeshStandardMaterial({color:0xbfefff,roughness:.12,metalness:.05,transparent:true,opacity:.86,emissive:0x000000});
 mesh(G.box,s.ice,[len/2,0,0],[len,1.2,6.4],roll);
 for(const z of [-3.2,3.2])mesh(G.box,mat(0xe6fbff,.3),[len/2,.9,z],[len,.6,.4],roll);
 // Braces: struts that swing up under the deck while you hold.
 s.struts=[];const strut=mat(kit.trim,.6);
 for(const x of [.25,.75])for(const z of [-1,1]){const g=new T.Group();g.position.set(len*x,-8,z*7);deck.add(g);mesh(G.rod,strut,[0,3.5,-z*1.7],[.55,8,.55],g).rotation.x=z*.45;s.struts.push({g,z});}
 // Strain gauge on a post at the near end.
 const gauge=new T.Group();gauge.position.set(-6,0,4);L.add(gauge);
 mesh(G.box,mat(0x22384c,.6),[0,6,0],[2.2,12.4,1.2],gauge);
 s.fill=mesh(G.box,glowMat(0x7cf2b0,.8),[0,0,.5],[1.6,1,1],gauge);s.fillMax=12;
 // Wind flags and blowing snow show direction and strength.
 s.flags=[];for(const x of [.1,.5,.9]){const p=new T.Group();p.position.set(len*x*Math.cos(deck.rotation.z),len*x*Math.sin(deck.rotation.z)+2,-9);L.add(p);
  mesh(G.rod,mat(0x5a6e80,.6),[0,4,0],[.3,8,.3],p);const flag=new T.Group();flag.position.y=7.2;p.add(flag);
  mesh(G.box,mat(0xff7a4d,.6),[0,0,2],[.2,1.8,4],flag);s.flags.push(flag);}
 s.snow=[];const flake=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthWrite:false});
 for(let j=0;j<36;j++){const n=mesh(G.box,flake,[Math.random()*len,Math.random()*20-4,Math.random()*30-15],[.35,.35,2.4],L);s.snow.push(n);}
 tube(geo.lift.map(p=>local(f,p)),.7,mat(kit.rail,.35),L,30);
 s.len=len;void W;void D;void H;
}
function braceUpdate(s,c,t,dt){
 const th=c?c.theta:0,strain=c?c.strain:0,wind=c?c.wind:0,braced=c?.braced?.()||false;
 s.roll.rotation.x=th;
 const warm=new T.Color(0xbfefff).lerp(new T.Color(0xff8a6a),strain);s.ice.color.copy(warm);
 s.ice.emissive.setHex(c?.cracked?0x551100:0);
 s.struts.forEach(({g})=>{g.scale.y+=((braced?1:.25)-g.scale.y)*.25;});
 s.fill.scale.y=Math.max(.05,strain*s.fillMax);s.fill.position.y=s.fill.scale.y/2;
 s.fill.material.color.setHSL(.38*(1-strain),.8,.55);s.fill.material.emissive.copy(s.fill.material.color);
 s.flags.forEach((fl,j)=>{fl.scale.z=Math.sign(wind||1)*(.35+Math.min(1,Math.abs(wind))*.9);fl.rotation.x=.12*Math.sin(t*9+j);});
 for(const n of s.snow){n.position.z+=wind*60*dt;n.position.x+=6*dt;if(n.position.z>15)n.position.z-=30;if(n.position.z<-15)n.position.z+=30;if(n.position.x>s.len)n.position.x=0;n.scale.z=.6+Math.abs(wind)*3;}
}

export function updateShowcase(s,run,t,camera,dt=1/60){
 if(!s)return;
 const c=run?.show||null;
 if(s.type==='chain')chainUpdate(s,c,t);
 else if(s.type==='bubble')bubbleUpdate(s,c,t,camera);
 else braceUpdate(s,c,t,dt);
}
// Is the clue on the back of the hollow facing this camera? (Orbit to see it.)
export function clueFacing(s,camera){
 if(s?.type!=='chain')return 0;
 const to=camera.position.clone().sub(s.clue.position).normalize();
 return to.dot(V(s.geo.clueNormal));
}
