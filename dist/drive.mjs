import {advance} from './passage.mjs';
import {dropFrom} from './drop.mjs';
import {Run,clamp,add,move} from './trail.mjs';
import {createShowcase,showcaseType,SHOWCASE_BUDGET} from './showcase.mjs';

// A single clutch drives all stations, including the ones ahead of the marble.
export function wheelFrame(g){
 const [dx,dy,dz]=g.delta.map(x=>x/4);
 const h=Math.hypot(dx,dz);
 return {radius:Math.hypot(h,dy),yaw:Math.atan2(-dz,dx),angle:Math.atan2(-dy,-h)};
}
function sweep(p,g,f){
 if(!g?.cam||f<=0||f>=1)return p;
 const [x,,z]=g.delta,d=Math.hypot(x,z)||1;
 const {sweep,twist,cut}=g.cam,a=f*Math.PI,bulge=Math.sin(a);
 const lateral=sweep*bulge*(cut%3===0?Math.cos(a):cut%3===1?1:Math.sin(3*a));
 p[0]-=z/d*lateral*Math.sign(twist);p[2]+=x/d*lateral*Math.sign(twist);
 return p;
}
export function carrier(p,g,x){
 if(g.drive!=='wheel')return sweep(add(p,g.delta,x),g,2*x);
 const {radius,yaw,angle}=wheelFrame(g),a=angle+Math.PI*2*x;
 const u=radius*Math.cos(a);
 return add(add(p,g.delta,.25),[u*Math.cos(yaw),radius*Math.sin(a),-u*Math.sin(yaw)]);
}
export function launchPath(p,q,f,g){
 const v=move(p,q,f);
 v[1]+=(q[1]-p[1]+24+(g?.cam?.sweep||0))*f*(1-f);
 return sweep(v,g,f);
}
// A risky shortcut: released high on a lift, the marble leaps over the next
// station and lands at the start of the track after it.
export function leapPath(from,to,f){
 const v=move(from,to,f),d=Math.hypot(to[0]-from[0],to[2]-from[2]);
 v[1]+=4*Math.max(26,.3*d+Math.max(0,from[1]-to[1])*.25)*f*(1-f);
 return v;
}
export const LEAP_TIME=1.15;
export function leapStart(cfg,j){const g=cfg.gates[j];return carrier(cfg.paths[j].at(-1),g,(g.shortcut.zone[0]+g.shortcut.zone[1])/2);}
// The shared clutch is also a flywheel: holding while the marble rolls speeds
// it up and builds strain. Past full strain the clutch slips and cannot hold
// the arches open until it has cooled.
export const CLUTCH={fill:2.6,cool:1.5,recover:.3,boost:.45};
// The sliding stops must clear the marble's 1.9-unit radius.
export function jawGap(g,x){
 const half=g.good[1]-.5;
 return clamp(1.9+3.2*(1-Math.abs(x-.5)/half),0,5.1);
}
export class Machine extends Run{
 constructor(cfg){
  super(cfg);
  const roll=this.arcs.reduce((t,a)=>t+clamp(a.length/cfg.speed,1.22,3.75),0);
  const budget={wheel:3.7,lift:1.6,pump:1.35,balance:2.1,tap:2.3,catch:2.55};
  this.showType=showcaseType(cfg);
  this.target=Math.ceil(roll+cfg.gates.reduce((t,g)=>t+(g.bore?10:budget[g.drive]),0)+(this.showType?SHOWCASE_BUDGET[this.showType]:0));
 }
 get stars(){return this.mode!=='won'?0:this.usedCheckpoint?1:this.elapsed<=this.target?3:2;}
 reset(){
  super.reset();this.drop=null;this.down=false;this.boarded=false;this.flight=null;this.shutter=0;
  this.show=null;this.route=this.route||'main';this.routeTaken=null;
  this.strain=0;this.overheated=false;this.boosting=false;this.leap=null;this.leaps=[];
  this.axes=this.cfg.gates.map((g,i)=>({
   x:['wheel','tap','catch'].includes(g.drive)?(this.axes?.[i].x??i*.23%1):0,
   v:0,pulse:0
  }));
 }
 // The level's showcase mechanism replaces its last gate (see showcase.mjs).
 get showActive(){
  if(!this.showType||this.mode!=='gate'||this.segment!==this.cfg.gates.length-1)return false;
  if(!this.show)this.show=createShowcase(this.cfg,{route:this.route});
  return true;
 }
 setRoute(r){this.route=r==='hollow'?'hollow':'main';if(this.show)this.route=this.show.setRoute(this.route);return this.route;}
 get inside(){return this.mode==='gate'&&this.gate?.bore;}
 get rollingGate(){return this.mode==='travel'&&this.cfg.shutters[this.segment];}
 get progress(){return this.age/clamp(this.arcs[this.segment].length/this.cfg.speed,1.22,3.75);}
 get approaching(){return this.rollingGate&&this.progress<.55;}
 get axis(){return this.axes[this.segment]}
 get phase(){return this.flight?this.flight.age/.95:this.axis?.x||0}
 get window(){
  if(this.mode!=='gate'||this.showActive)return false;
  if(this.waiting)return false;
  if(!this.flight&&['tap','catch'].includes(this.gate.drive))return jawGap(this.gate,this.phase)>=1.9;
  const [a,b]=this.band;return this.phase>=a&&this.phase<=b;
 }
 get waiting(){return this.mode==='gate'&&!this.showActive&&!this.boarded&&!['tap','catch'].includes(this.gate.drive);}
 get band(){return this.flight?[.48+this.cfg.index*.017,.94-this.cfg.index*.008]:this.gate.good}
 press(){
  if(this.down||this.mode==='fall')return;
  if(this.mode==='lost'){this.show=null;this.drop=null;}
  if(this.mode!=='gate'&&this.mode!=='travel')super.press();
  this.down=this.held=true;
  for(const a of this.axes)a.pulse=1;
  if(this.mode!=='gate')return;
  if(this.inside){
   if(this.cfg.key==='reef'&&this.axis.v<.14)this.axis.v+=.215;
   return;
  }
  if(this.showActive){this.show.press();return;}
  if(this.gate.drive==='wheel'){
   if(this.window)this.pass();
   return;
  }
  if(this.flight){
   if(this.flight.caught)return;
   // The spring latch on later catches engages only once the marble is airborne.
   if(this.cfg.index>=5&&this.phase<.36)return;
   this.flight.caught=true;
  }else if(['tap','catch'].includes(this.gate.drive)){
   if(!this.window){this.pos=add(this.pos,[0,3,0]);this.fail('Blocked launcher');}
   else this.flight={age:0,caught:this.gate.drive==='tap',extension:0};
  }
 }
 release(cancel=false){
  if(!this.down)return;
  this.down=this.held=false;
  if(this.mode!=='gate')return;
  if(this.inside)return;
  if(this.showActive){if(cancel)this.show.down=false;else this.show.release();return;}
  if(cancel||this.waiting)return;
  if(['lift','pump','balance'].includes(this.gate.drive)){
   if(this.window)this.pass();
   else if(this.inShortcut)this.jump();
   else if(this.phase>this.band[1])this.fail('Missed landing');
  }
 }
 get inShortcut(){
  const z=this.mode==='gate'&&!this.showActive&&!this.inside&&this.gate.shortcut?.zone;
  return !!z&&this.boarded&&this.phase>=z[0]&&this.phase<=z[1];
 }
 jump(){
  const j=this.segment,from=this.pos.slice();
  this.leap={gate:j,from,to:this.cfg.paths[j+2][0].slice(),age:0};this.leaps.push(j);
  this.flight=null;this.boarded=false;this.held=false;this.enter('leap');
 }
 land(){
  const j=this.leap.gate;this.leap=null;
  this.segment=j+2;this.offset=null;this.action={gate:j,age:0,value:this.phase};
  const cp=this.cfg.checkpointAt;
  if(cp&&this.cfg.gates.length>3&&!this.checkpoint&&this.segment>=cp)this.checkpoint=this.segment;
  this.held=this.down;this.enter('travel');
 }
 pass(){
  super.pass();this.flight=null;this.boarded=false;this.held=this.down;
  if(!this.cfg.checkpointAt)this.checkpoint=0;
 }
 fail(reason){this.leap=null;super.fail(reason);this.drop=dropFrom(this.cfg.key,this.fall);this.down=false;this.flight=null;this.boarded=false;}
 tick(dt){
  dt=Math.min(dt,.05);
  if(!Number.isFinite(dt)||dt<=0)return;
  if(this.mode==='fall'){
   this.age+=dt;this.pos=this.drop.at(this.age);
   if(this.age>=this.drop.duration+this.drop.bounce)this.enter('lost');
   return;
  }
  if(this.mode==='lost')return;
  if(this.mode==='leap'){
   this.age+=dt;this.elapsed+=dt;
   const f=clamp(this.age/LEAP_TIME);this.pos=leapPath(this.leap.from,this.leap.to,f*f*(3-2*f)*.35+f*.65);
   if(f>=1)this.land();
  }
  // Flywheel: boost while rolling with the clutch held; strain slips the clutch.
  const rolling=this.mode==='travel';
  this.boosting=rolling&&this.down&&!this.overheated;
  if(this.boosting){
   this.strain=Math.min(1,this.strain+dt/CLUTCH.fill);
   if(this.strain>=1){this.overheated=true;this.boosting=false;}
  }else if(!(this.down&&rolling))this.strain=Math.max(0,this.strain-dt/CLUTCH.cool);
  if(this.overheated&&this.strain<=CLUTCH.recover)this.overheated=false;
  this.shutter=clamp(this.shutter+dt*(this.down&&!this.overheated?4:-5));
  this.axes.forEach((a,i)=>{
   const g=this.cfg.gates[i];
   if(g.bore)return;
   const dock=this.mode==='gate'&&this.segment===i&&this.boarded&&a.x>=.41&&a.x<=.64;
   a.pulse=Math.max(0,a.pulse-dt*3);
   if(['tap','catch','wheel'].includes(g.drive)){
    const previous=a.x;
    a.x=(a.x+dt/g.period)%1;
    if(g.drive==='wheel'&&this.mode==='gate'&&this.segment===i&&a.x<previous)this.boarded=true;
   }else if(g.drive==='balance'){
    a.v+=(this.down?2.5:-1.85)*dt;
    a.v*=Math.exp(-dt*3.6);a.x=clamp(a.x+a.v*dt*(dock?.58:1));
    if(!a.x||a.x===1)a.v=0;
   }else{
    const speed=(g.drive==='pump'?.50:.39)*(1+.36*Math.sin(a.x*Math.PI*(g.cam?.lobes||4)+(g.cam?.twist||0)));
    a.x=clamp(a.x+dt*(this.down?speed*(dock?.67:1):-.74),0,.78);
   }
  });
  if(this.mode==='leap')return;
  if(this.mode!=='gate'){
   const crossing=this.approaching;
   if(this.boosting)this.age+=dt*CLUTCH.boost;
   super.tick(dt);
   if(crossing&&!this.approaching&&this.shutter<.85){
    this.fail(this.overheated?'Clutch slipped':'Closed arch');
    return;
   }
   this.held=this.down;
   if(this.mode==='gate'){
    this.boarded=this.axis.x<.018;
    this.pickup=0;
    if(this.inside){this.axis.x=0;this.axis.v=0;this.boarded=true;}
   }
   return;
  }
  this.elapsed+=dt;this.age+=dt;
  if(this.inside){advance(this,dt);return;}
  if(this.showActive){
   const previous=this.pos;
   this.show.tick(dt);this.pos=this.show.pos.slice();
   if(this.show.retries){
    // A low bubble can reset its local simulation on the same tick.
    if(this.show.state==='rest')this.pos=previous;
    this.fail(this.show.reason||'Missed transfer');return;
   }
   if(this.show.result==='pass'){this.routeTaken=this.show.routeTaken;this.pass();}
   return;
  }
  const g=this.gate,p=this.cfg.paths[this.segment].at(-1);
  if(this.waiting){
   if(g.drive!=='wheel'){
    // An arriving marble calls the empty lift back, even if the shared
    // clutch was held through the preceding arch.
    this.pickup+=dt;
    if(this.phase<=.01||this.pickup>.18){
     this.axis.x=Math.max(0,this.axis.x-dt*1.9);this.axis.v=0;
     if(this.axis.x<=.01){this.axis.x=0;this.boarded=true;}
    }
   }
   return;
  }
  if(this.flight){
   this.flight.age+=dt;
   const f=clamp(this.phase);
   if(!this.flight.caught){
    const latch=this.flight;
    latch.extension=clamp(latch.extension+dt*(this.down?2.25:-3.2));
    if(latch.extension>=1)latch.caught=true;
   }
   this.pos=launchPath(p,this.cfg.exits[this.segment],f,g);
   if(f===1)this.flight.caught?this.pass():this.fail('Missed catch');
  }else if(g.drive==='wheel'){
   if(this.boarded)this.pos=carrier(p,g,this.phase);
  }else if(!['tap','catch'].includes(g.drive)){
   this.pos=carrier(p,g,this.phase);
   if(this.phase>.76)this.fail('Overshoot');
  }
 }
}
