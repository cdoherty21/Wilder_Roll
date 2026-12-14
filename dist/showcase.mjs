import {inventions,invention} from './inventions.mjs';
// Showcase mechanisms: one per biome, replacing the LAST gate of a level with
// a small continuous simulation whose outcome depends on visible physics, not
// on tapping inside a timing band. Pure logic (no three.js) so it can be tested.
//
//   tree-3 (Mushroom Steps)  'chain'  fern -> pinecone basket -> cord -> root bridge
//                                     + optional secret route through the hollow
//   reef-3 (Reef Grotto)     'bubble' grow a bubble; pop height picks the shelf
//   peak-1 (Creek Bed)       'brace'  brace an ice bridge against gusting wind
//
// Each controller starts at the gate point G (end of the second-last path) and
// ends at X (start of the level's final path), so the marked start, finish and
// the rest of the level are unchanged.
import {spine} from './terrain.mjs';

export const SHOWCASE={...Object.fromEntries(Object.entries(inventions).map(([id,[type]])=>[id,type])),'tree-3':'chain','reef-3':'bubble','peak-1':'brace'};
export const showcaseType=stage=>SHOWCASE[stage?.id]||null;
export const COSMETICS={heartwood:{name:'Heartwood',hint:'Finish Mushroom Steps through the hollow'}};

const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const add=(p,q,k=1)=>[p[0]+q[0]*k,p[1]+q[1]*k,p[2]+q[2]*k];
const mixv=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};

// Local frame: x along the transfer, y up, z outward (toward the default camera).
export function frameFor(stage){
 const n=stage.gates.length,G=stage.paths[n-1].at(-1).slice(),X=stage.paths[n][0].slice();
 const u=norm([X[0]-G[0],0,X[2]-G[2]]);
 let w=[-u[2],0,u[0]];
 const [sx,sz]=spine(stage.key,G[1]);
 if(w[0]*(G[0]-sx)+w[2]*(G[2]-sz)<0)w=w.map(v=>-v);
 const D=Math.hypot(X[0]-G[0],X[2]-G[2]),H=X[1]-G[1];
 const at=(x,y,z=0)=>[G[0]+u[0]*x+w[0]*z,G[1]+y,G[2]+u[2]*x+w[2]*z];
 return {G,X,u,w,D,H,at,key:stage.key};
}
// Sample a polyline (array of points) at fraction f by arc length.
export function along(pts,f){
 const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(...pts[i].map((v,k)=>v-pts[i-1][k])));
 const d=clamp(f)*L.at(-1);let i=1;while(i<pts.length-1&&L[i]<d)i++;
 const seg=L[i]-L[i-1]||1;return mixv(pts[i-1],pts[i],(d-L[i-1])/seg);
}
const lengthOf=pts=>pts.reduce((s,p,i)=>i?s+Math.hypot(...p.map((v,k)=>v-pts[i-1][k])):0,0);

// ---------------------------------------------------------------- REDWOOD
// Hold to bend the fern, release to flick. A caught marble loads the basket;
// the basket drops and its cord swings a root bridge up into place. The bridge
// is an underdamped pendulum: tap to tip the marble out while it swings (fast,
// risky: the marble rolls with the bridge's real tilt) or wait until it settles.
// Root bridge: angle at which a swinging bridge throws the marble off; pendulum damping.
export const THROW={a:.55,damp:1.2};
export function chainGeometry(f){
 const {D,H,at}=f;
 const g=2.4*D,alpha=76*Math.PI/180;   // steep enough that the marble is falling at the basket
 const basket=[.42*D,H+.16*D],rb=.075*D;
 const pivot=[.62*D,H],bridgeLen=.38*D;          // bridge pivots at its near end, tip reaches X
 const pulley=[[.42*D,H+.48*D],[D,H+.48*D]];
 const basketLow=[.42*D,H+.02*D];
 // Launch speeds that put the marble through the basket mouth on the way down.
 const speedFor=(x,y)=>Math.sqrt(g*x*x/(2*Math.cos(alpha)**2*Math.max(.01,x*Math.tan(alpha)-y)));
 const vLow=speedFor(basket[0],basket[1]-rb*.7),vHigh=speedFor(basket[0],basket[1]+rb*.7);
 // Bend 0.42..0.72 lands in the basket: soft = short, hard = over the top.
 const vOf=b=>vLow+(b-.42)/.30*(vHigh-vLow);
 // Secret: a split in the bark on the back of a hollow bough. Needs a softer, more exact flick.
 const hollowIn=[.20*D,0,-.30*D];
 const dh=Math.hypot(hollowIn[0],hollowIn[2]),vh=vOf(.585);
 hollowIn[1]=dh*Math.tan(alpha)-g*dh*dh/(2*vh*vh*Math.cos(alpha)**2);
 const hollow=[hollowIn,[.32*D,hollowIn[1]+.10*D,-.40*D],[.55*D,hollowIn[1]+.22*D,-.38*D],[.78*D,H*.75+.05*D,-.22*D],[.93*D,H,-.07*D],[D,H,0]].map(p=>at(...p));
 return {g,alpha,basket,rb,pivot,bridgeLen,chuteTime:.35,throwAngle:THROW.a,pulley,basketLow,vOf,hollowIn,hollow,rh:rb*.3,clue:at(hollowIn[0]+.06*D,hollowIn[1]+.05*D,hollowIn[2]-.02*D),
  clueNormal:norm([-f.w[0]*.75+f.u[0]*.66,0,-f.w[2]*.75+f.u[2]*.66])};
}
// The aim guide and the actual launch use the same velocity and gravity.
export function fernShot(geo,bend,route='main'){
 const hollow=route==='hollow';
 const target=hollow?geo.hollowIn:[geo.basket[0],geo.basket[1],0];
 const range=Math.hypot(target[0],target[2]),dir=norm([target[0],0,target[2]]);
 const speed=geo.vOf(bend),h=speed*Math.cos(geo.alpha),vy=speed*Math.sin(geo.alpha),vx=h*dir[0],vz=h*dir[2];
 const flight=range/h,at=t=>[vx*t,(vy-.5*geo.g*t)*t,vz*t],offset=at(flight)[1]-target[1];
 const tolerance=hollow?geo.rh:geo.rb*.7;
 return {vx,vy,vz,at,flight,offset,tolerance,verdict:Math.abs(offset)<=tolerance?'in':offset<0?'short':'over'};
}
function chainController(stage,opts){
 const f=frameFor(stage),geo=chainGeometry(f),{D,H,at}=f;
 const c={type:'chain',frame:f,geo,route:opts.route==='hollow'?'hollow':'main',pos:f.G.slice(),down:false,result:null,reason:'',
  retries:0,state:'aim',bend:0,flight:null,basketY:geo.basket[1],basketV:0,theta:-Math.PI/2,omega:0,s:0,v:0,timer:0,committed:false,
  routeTaken:null,tip:0,crossStartTheta:null};
 c.reset=()=>{Object.assign(c,{state:'aim',bend:0,flight:null,basketY:geo.basket[1],basketV:0,theta:-Math.PI/2,omega:0,s:0,v:0,timer:0,committed:false,tip:0});c.pos=f.G.slice();};
 c.canChooseRoute=()=>c.state==='aim'&&!c.committed;
 c.setRoute=r=>{if(c.canChooseRoute())c.route=r==='hollow'?'hollow':'main';return c.route;};
 c.press=()=>{
  c.down=true;
  // Tipping the loaded basket is the second decision.
  if(c.state==='loaded'){c.state='tip';c.timer=0;c.tip=1;}
 };
 c.release=()=>{
  c.down=false;
  if(c.state==='aim'&&c.bend>.08){
   const {vx,vy,vz,verdict}=fernShot(geo,c.bend,c.route);
   c.flight={x:0,y:0,z:0,vx,vz,vy,t:0,bend:c.bend,target:c.route,aimVerdict:verdict};
   c.committed=true;c.state='flight';
  }
 };
 const miss=reason=>{c.state='miss';c.reason=reason;c.timer=0;c.retries++;c.fallV=[0,0,0];};
 c.local=()=>c.flight?[c.flight.x,c.flight.y,c.flight.z]:null;
 c.tick=dt=>{
  c.timer+=dt;
  // The fern bends with the shared input in every state (it is part of the machine).
  const goal=c.down?1:0;c.bend+=clamp(goal-c.bend,-dt*(c.state==='aim'?1:4),dt*.62);
  if(c.state==='flight'){
   const F=c.flight,px=F.x;F.t+=dt;F.x+=F.vx*dt;F.z+=F.vz*dt;F.y+=(F.vy-.5*geo.g*dt)*dt;F.vy-=geo.g*dt;
   c.pos=at(F.x,F.y,F.z);
   if(F.target==='main'){
    // Swept test: where was the marble when it crossed the basket's centre line?
    const bx=geo.basket[0];
    if(px<bx&&F.x>=bx&&F.verdict==null){
     F.verdict=F.aimVerdict;
     if(F.verdict==='in'){c.state='basket';c.timer=0;c.routeTaken='main';c.pos=at(bx,geo.basket[1],0);return;}
     if(F.verdict==='short'){F.vx*=-.25;F.vy=Math.min(F.vy,0);}   // clips the rim and drops
    }
    if(F.y<-.18*D||F.t>3)return miss(F.verdict==='over'?'Too hard: the marble sailed over the basket.':'Too soft: the marble hit the basket rim and dropped.');
   }else{
    // Same swept test against the split in the bark, by distance travelled out from the fern.
    const h=geo.hollowIn,dh=Math.hypot(h[0],h[2]),r0=Math.hypot(px,F.z-F.vz*dt),r1=Math.hypot(F.x,F.z);
    if(r0<dh&&r1>=dh&&F.verdict==null){
     F.verdict=F.aimVerdict;
     if(F.verdict==='in'){c.state='hollow';c.timer=0;c.routeTaken='hollow';return;}
     if(F.verdict==='short'){F.vx*=-.25;F.vz*=-.25;F.vy=Math.min(F.vy,0);}
    }
    if(F.y<-.18*D||F.t>3)return miss(F.verdict==='over'?'Too hard: the marble flew over the split in the bark.':'Too soft: the marble hit the bark below the split.');
   }
   return;
  }
  if(c.state==='hollow'){
   c.pos=along(geo.hollow,clamp(c.timer/1.7));
   if(c.timer>=1.7){c.state='done';c.result='pass';}
   return;
  }
  if(c.state==='miss'){
   c.fallV=add(c.fallV,[0,-geo.g*.8*dt,0]);c.pos=add(c.pos,c.fallV,dt);
   if(c.timer>1.1)c.reset();
   return;
  }
  // Basket: a loaded basket out-weighs the bridge and falls; empty it rises again.
  // Once down, a pawl latches the basket so the bridge stays up while the marble crosses.
 const loaded=['basket','dropping','loaded','tip','cross','done'].includes(c.state);
  const top=geo.basket[1],low=geo.basketLow[1];
  c.basketV+=(loaded?-1.6:1.1)*geo.g*.3*dt;c.basketV*=Math.exp(-2.2*dt);
  c.basketY=clamp(c.basketY+c.basketV*dt,low,top);
  if(c.basketY===low||c.basketY===top)c.basketV=0;
  const pull=(top-c.basketY)/(top-low);                // cord pulled in, 0..1
  // Bridge: underdamped pendulum driven toward the angle the cord sets.
  const target=-Math.PI/2*(1-pull);
  const k=10.5,damp=THROW.damp;
  c.omega+=(k*(target-c.theta)-damp*c.omega)*dt;c.theta+=c.omega*dt;
  if(c.theta>.95){c.theta=.95;c.omega=-Math.abs(c.omega)*.4;}
  if(c.state==='basket'){c.state='dropping';}
  if(c.state==='basket'||c.state==='dropping'||c.state==='loaded')c.pos=at(geo.basket[0],c.basketY+.02*D,0);
  if(c.state==='dropping'&&c.basketY<=low+1e-6)c.state='loaded';
  if(c.state==='tip'){
   // The basket tips the marble down a short chute onto the bridge's hinge end.
   const k=clamp(c.timer/geo.chuteTime),a=[geo.basket[0],geo.basketLow[1]+.02*D],b=geo.pivot;
   c.pos=at(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k+.05*D*Math.sin(k*Math.PI)+.03*D*k,0);
   if(k>=1){c.state='cross';c.s=0;c.v=.95*geo.bridgeLen;c.crossStartTheta=c.theta;}
  }
  if(c.state==='cross'){
   // The marble rolls along the swinging bridge: its real tilt speeds it up or rolls it back.
   const L=geo.bridgeLen;
   c.v+=-.95*geo.g*Math.sin(c.theta)*dt;c.s+=c.v*dt;
   const p=[geo.pivot[0]+Math.cos(c.theta)*c.s,geo.pivot[1]+Math.sin(c.theta)*c.s];
   c.pos=at(p[0],p[1]+.03*D,0);
   if(c.s<-.02*L)return miss('The bridge was still swinging up: the marble rolled back off it.');
   if(Math.abs(c.theta)>geo.throwAngle&&c.s>.1*L)return miss('The bridge swung too steeply and threw the marble off.');
   if(c.s>=L){c.state='done';c.result='pass';}
  }
  if(c.state==='aim')c.pos=f.G.slice();
 };
 return c;
}

// ---------------------------------------------------------------- REEF
// Hold to grow a bubble around the marble; it rises with the bubble. Release to
// pop: the marble drifts with the current and falls, landing on whichever shelf
// its real trajectory meets. Low shelf = safe, then a slow kelp current up.
// High shelf = shortcut straight to the exit. Too low = back to the sand.
export function bubbleGeometry(f){
 const {D,H,at}=f;
 const shelves=[
  {name:'low',y:.42*H,x0:.22*D,x1:.62*D},
  {name:'high',y:1.0*H,x0:.18*D,x1:.56*D}
 ];
 const spines=1.36*H;
 const lowRoute=[[.62*D,.42*H,0],[.78*D,.46*H,.22*D],[.98*D,.62*H,.12*D],[.86*D,.80*H,-.10*D],[.92*D,.94*H,.02*D],[D,H,0]].map(p=>at(...p));
 const highRoute=[[.56*D,H,0],[.78*D,H,0],[D,H,0]].map(p=>at(...p));
 return {shelves,spines,lowRoute,highRoute,rise:.42*H,drift:.35*D,grav:1.15*H,lowTime:4.4,highTime:.9};
}
function bubbleController(stage){
 const f=frameFor(stage),geo=bubbleGeometry(f),{D,H,at}=f;
 const c={type:'bubble',frame:f,geo,pos:f.G.slice(),down:false,result:null,reason:'',retries:0,
  state:'rest',bubble:0,x:0,y:0,vx:0,vy:0,timer:0,landed:null,routeTaken:null,popAt:null,route:'main'};
 c.reset=()=>{Object.assign(c,{state:'rest',bubble:0,x:0,y:0,vx:0,vy:0,timer:0,landed:null});c.pos=f.G.slice();};
 c.canChooseRoute=()=>false;c.setRoute=()=>c.route;
 c.press=()=>{c.down=true;if(c.state==='rest'){c.state='rising';c.timer=0;}};
 const pop=()=>{c.state='falling';c.popAt=c.y;c.vx=geo.drift;c.vy=c.vy*.25;c.timer=0;};
 c.release=()=>{c.down=false;if(c.state==='rising')pop();};
 c.tick=dt=>{
  c.timer+=dt;
  if(c.state==='rising'){
   c.bubble=clamp(c.bubble+dt*2.4);
   const target=geo.rise*c.bubble;c.vy+=(target-c.vy)*clamp(dt*4);
   c.y+=c.vy*dt;c.x=Math.min(.10*D,c.x+.05*D*dt);
   if(c.y>=geo.spines){c.state='miss';c.reason='The bubble rose into the urchin spines and burst.';c.vx=-.2*D;c.vy=0;c.timer=0;c.retries++;}
  }else if(c.state==='falling'||c.state==='miss'){
   c.bubble=Math.max(0,c.bubble-dt*6);
   const y0=c.y;c.vy-=geo.grav*dt;c.vy*=Math.exp(-.6*dt);c.y+=c.vy*dt;c.x+=c.vx*dt;
   if(c.state==='falling'){
    for(const s of [...geo.shelves].sort((a,b)=>b.y-a.y)){
     if(y0>=s.y&&c.y<s.y&&c.x>=s.x0&&c.x<=s.x1){c.y=s.y;c.state='landed';c.landed=s.name;c.routeTaken=s.name;c.timer=0;break;}
    }
   }
   if(c.y<=0&&c.state!=='landed'){
    // Back on the sand at the column's foot: a gentle, instant retry.
    if(c.state==='falling'){c.reason='Popped too low: the current carried the marble back down to the sand.';c.retries++;}
    c.reset();
   }
  }else if(c.state==='landed'){
   const route=c.landed==='high'?geo.highRoute:geo.lowRoute,dur=c.landed==='high'?geo.highTime:geo.lowTime;
   // Roll from the landing point onto the route start, then ride it.
   const p=clamp(c.timer/dur);c.pos=along([at(c.x,c.y,0),...route],p);
   if(p>=1){c.state='done';c.result='pass';}
   return;
  }
  if(c.state!=='done')c.pos=at(c.x,c.y,0);
 };
 return c;
}

// ---------------------------------------------------------------- ALPINE
// Wind gusts tilt an ice bridge. The first press opens the gate and commits the
// marble; holding braces the bridge, but bracing builds strain (faster in
// strong wind) that only recovers while you let go. Brace through gusts, rest
// in lulls. Too much tilt drops the marble; too much strain cracks the brace.
// Brace tuning: strain per second braced (base + gust*|wind|), recovery per second resting, crossing time.
export const BR={base:.3,gust:.3,rest:.8,cross:4.8};
export function windAt(t){
 const period=4.6,k=Math.floor(t/period),ph=t-k*period,dir=k%2?-1:1;
 const env=ph>2.2&&ph<4.2?Math.sin((ph-2.2)/2*Math.PI)**2:0;
 return .22*Math.sin(1.7*t)+dir*env;
}
export function braceGeometry(f){
 const {D,H,at}=f;
 const start=[0,0,0],end=[.62*D,.12*H,0];
 const lift=[[.62*D,.12*H,0],[.80*D,.30*H,.10*D],[.94*D,.62*H,.04*D],[D,H,0]].map(p=>at(...p));
 return {start:at(...start),end:at(...end),startL:start,endL:end,lift,crossTime:BR.cross,liftTime:1.5};
}
function braceController(stage){
 const f=frameFor(stage),geo=braceGeometry(f);
 const c={type:'brace',frame:f,geo,pos:f.G.slice(),down:false,result:null,reason:'',retries:0,
  state:'wait',wind:0,clock:0,theta:0,omega:0,strain:0,cracked:false,s:0,timer:0,route:'main',routeTaken:null};
 c.reset=()=>{Object.assign(c,{state:'wait',theta:0,omega:0,strain:0,cracked:false,s:0,timer:0});c.pos=f.G.slice();};
 c.canChooseRoute=()=>false;c.setRoute=()=>c.route;
 c.braced=()=>c.down&&!c.cracked&&c.state!=='miss';
 c.press=()=>{c.down=true;if(c.state==='wait'){c.state='cross';c.s=0;c.timer=0;}};
 c.release=()=>{c.down=false;};
 c.tick=dt=>{
  c.clock+=dt;c.timer+=dt;c.wind=windAt(c.clock);
  const braced=c.braced();
  const k=braced?140:16,damp=braced?20:3.2;
  c.omega+=(9*c.wind-k*c.theta-damp*c.omega)*dt;c.theta+=c.omega*dt;
  if(braced&&c.state==='cross'){c.strain+=dt*(BR.base+BR.gust*Math.abs(c.wind));if(c.strain>=1){c.strain=1;c.cracked=true;}}
  else if(!c.cracked)c.strain=Math.max(0,c.strain-dt*BR.rest);
  if(c.state==='cross'){
   c.s=clamp(c.timer/geo.crossTime);
   const p=mixv(geo.start,geo.end,c.s);
   // The marble slides toward the low side as the bridge rolls.
   c.pos=add(p,f.w,-Math.sin(c.theta)*.05*f.D);
   if(Math.abs(c.theta)>.34&&c.s>.04){c.state='miss';c.reason=c.cracked?'The brace cracked under the strain and the wind tipped the bridge.':'Let go in a gust: the bridge tilted and dropped the marble.';c.timer=0;c.retries++;c.fall=c.pos.slice();return;}
   if(c.s>=1){c.state='lift';c.timer=0;c.routeTaken='main';}
  }else if(c.state==='lift'){
   const p=clamp(c.timer/geo.liftTime);c.pos=along(geo.lift,p);
   if(p>=1){c.state='done';c.result='pass';}
  }else if(c.state==='miss'){
   c.pos=add(c.fall,[f.w[0]*Math.sign(c.theta)*-.1*f.D*c.timer,-f.H*.9*c.timer*c.timer,f.w[2]*Math.sign(c.theta)*-.1*f.D*c.timer]);
   if(c.timer>1.1)c.reset();
  }else c.pos=f.G.slice();
 };
 return c;
}

export function createShowcase(stage,opts={}){
 const type=showcaseType(stage);
 if(inventions[stage.id])return invention(frameFor(stage),type);
 if(type==='chain')return chainController(stage,opts);
 if(type==='bubble')return bubbleController(stage,opts);
 if(type==='brace')return braceController(stage,opts);
 return null;
}
// Extra seconds the showcase adds to the three-star target time.
export const SHOWCASE_BUDGET={...Object.fromEntries(Object.values(inventions).map(([type])=>[type,6])),chain:6.5,bubble:6,brace:8};

// ---------------------------------------------------------------- cosmetics (local only)
const CKEY='wilderroll-cosmetics-1';
export function loadCosmetics(storage=globalThis.localStorage){
 let c={};try{c=JSON.parse(storage?.getItem(CKEY)||'{}')||{};}catch{}
 const unlocked=Array.isArray(c.unlocked)?c.unlocked.filter(k=>COSMETICS[k]):[];
 return {unlocked,equipped:unlocked.includes(c.equipped)?c.equipped:null,secretSeen:!!c.secretSeen};
}
export function saveCosmetics(c,storage=globalThis.localStorage){
 try{storage?.setItem(CKEY,JSON.stringify({unlocked:c.unlocked,equipped:c.equipped,secretSeen:!!c.secretSeen}));}catch{}
}
// Returns true if this was the first unlock (and equips it).
export function awardCosmetic(c,id){
 if(!COSMETICS[id]||c.unlocked.includes(id))return false;
 c.unlocked.push(id);c.equipped=id;return true;
}
