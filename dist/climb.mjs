// Full Biome Run, input recording/replay and Watch the Climb. Pure logic, no DOM.
//
// Full Biome Run: all 10 levels of a biome as one continuous climb. Each level
// ends exactly where the next begins, so the next section's machine takes over
// from the same point with no menu or loading. One running clock. A fall offers
// a quick retry of the current section (marks the run "assisted") or a restart
// from the bottom (stays clean). Records are kept apart from level times, and
// an assisted run never replaces a clean record.
import {Machine} from './drive.mjs';
import {autoPlay} from './autoplay.mjs';

const safeLocal=()=>{try{return globalThis.localStorage;}catch{return null;}};
export const CLIMB_KEY='wilderroll-climb-1';
export const REPLAY_KEY='wilderroll-replays-1';
export const STEP=1/60;            // fixed simulation step: recordings replay exactly
// v2: the clutch flywheel and shortcuts changed how held inputs play out.
const REPLAY_VERSION=2;

const readJSON=(storage,key)=>{try{return JSON.parse(storage?.getItem(key)||'{}')||{};}catch{return {};}};
const writeJSON=(storage,key,v)=>{try{storage?.setItem(key,JSON.stringify(v));}catch{}};

// ---------------------------------------------------------------- access
// Existing clears count. Free-only owners never get the run: it would pass
// through paid sections. canPlay(i) is the store's per-level gate.
export function climbStatus(stages,saved,canPlay=()=>true){
 const cleared=stages.filter(s=>saved?.[s.id]?.done).length;
 const paid=stages.every((_,i)=>canPlay(i));
 return {cleared,total:stages.length,allCleared:cleared===stages.length,needsFullGame:!paid,unlocked:cleared===stages.length&&paid};
}

// ---------------------------------------------------------------- the run
export class Climb{
 constructor(stages,{canPlay=()=>true}={}){
  stages.forEach((s,i)=>{if(!canPlay(i))throw new Error('Full Biome Run needs the full game: '+s.id+' is locked');});
  this.stages=stages;this.restart();
 }
 restart(){
  this.index=0;this.time=0;this.assisted=false;this.sectionRetries=0;this.handoffs=0;this.splits=[];
  this.mode='ready';this.down=false;this.machine=new Machine(this.stages[0]);
 }
 get stage(){return this.stages[this.index];}
 get pos(){return this.machine.pos;}
 get lost(){return this.machine.mode==='lost';}
 press(){
  if(this.mode==='done')return;
  if(this.lost){this.retrySection();return;}
  this.down=true;if(this.mode==='ready')this.mode='running';
  this.machine.press();
 }
 release(cancel=false){this.down=false;this.machine.release(cancel);}
 // Quick retry: same section, from its start. Makes the run assisted.
 retrySection(){
  if(this.mode==='done')return;
  this.assisted=true;this.sectionRetries++;this.mode='running';
  this.machine=new Machine(this.stage);this.machine.press();this.machine.release();
 }
 tick(dt){
  if(this.mode!=='running')return null;
  this.time+=dt;this.machine.tick(dt);
  if(this.machine.usedCheckpoint)this.assisted=true;
  if(this.machine.mode!=='won')return null;
  this.splits.push(this.time);
  if(this.index===this.stages.length-1){this.mode='done';return 'done';}
  // Hand off: the next machine starts rolling from the exact point this one finished.
  const from=this.machine.pos;this.index++;this.handoffs++;
  const m=new Machine(this.stage);m.press();if(!this.down)m.release();this.machine=m;
  this.lastHandoff={from,to:m.cfg.start};
  return 'handoff';
 }
}

// ---------------------------------------------------------------- records (separate from level times)
export function loadClimbRecords(storage=safeLocal()){return readJSON(storage,CLIMB_KEY);}
export function recordClimb(records,biome,{time,assisted},storage=safeLocal()){
 const r=records[biome]||={clean:null,assisted:null};
 const kind=assisted?'assisted':'clean',prev=r[kind];
 const better=!prev||time<prev.time;
 if(better)r[kind]={time};
 writeJSON(storage,CLIMB_KEY,records);
 return {kind,better};
}

// ---------------------------------------------------------------- recording and replay
// Records press/release on fixed steps so the same inputs reproduce the same run.
export class Recorder{
 constructor(stage){this.stage=stage;this.restart();}
 // Called just before the press that starts an attempt from the bottom of the
 // level. The ever-turning wheels keep their phase across attempts, so it is saved.
 restart(axes=null){this.step=0;this.events=[];this.init=axes?axes.map(a=>a.x):null;}
 input(kind){this.events.push([this.step,kind]);}   // 'p' press, 'r' release, 'c' cancel, 'h' main route, 'H' hollow route
 tick(){this.step++;}
 toJSON(elapsed,route){return {v:REPLAY_VERSION,sig:signature(this.stage),steps:this.step,elapsed,route:route||'main',init:this.init,events:this.events};}
}
// A level's shape, so a recording is not replayed against a changed level.
export const signature=s=>[['tree-1','tree-10','peak-7','peak-9','reef-4','reef-6'].includes(s.id)?'kinetic':'hollow',s.id,s.gates.length,s.paths.length,s.paths.map(p=>p.length).join('.')].join(':');
export function loadReplays(storage=safeLocal()){return readJSON(storage,REPLAY_KEY);}
// Keep the fastest clean clear of each level.
export function storeReplay(replays,stage,rec,{elapsed,usedCheckpoint,route},storage=safeLocal()){
 if(usedCheckpoint)return false;
 const prev=replays[stage.id];
 if(validReplay(stage,prev)&&prev.elapsed<=elapsed)return false;
 replays[stage.id]=rec.toJSON(elapsed,route);writeJSON(storage,REPLAY_KEY,replays);return true;
}
export function applyInput(m,kind){
 if(kind==='p')m.press();else if(kind==='r')m.release();else if(kind==='c')m.release(true);
 else if(kind==='h')m.setRoute('main');else if(kind==='H')m.setRoute('hollow');
}
// A machine set up exactly as it was when the recording started.
export function replayMachine(stage,rec){
 const m=new Machine(stage);
 if(rec?.init)m.axes.forEach((a,i)=>{if(Number.isFinite(rec.init[i]))a.x=rec.init[i];});
 return m;
}
export const validReplay=(stage,rec)=>!!rec&&rec.v===REPLAY_VERSION&&rec.sig===signature(stage)&&Array.isArray(rec.events);

// ---------------------------------------------------------------- Watch the Climb
// Plays the biome bottom to top. Sections with a valid recording replay the
// player's own best clear; the rest use the authored player and are labelled as
// such. It owns its machines and never writes to storage.
export function createCinematic(stages,replays={}){
 const sections=stages.map(s=>{const rec=validReplay(s,replays[s.id])?replays[s.id]:null;return {stage:s,source:rec?'replay':'authored',rec};});
 const mine=sections.filter(x=>x.source==='replay').length;
 const c={sections,index:0,step:0,cursor:0,done:false,
  title:mine===sections.length?'Your climb: replays of your best clears':
   mine===0?'Showcase climb: an authored demonstration, not your run':
   'Your climb, with authored sections where no recording of yours exists',
  machine:null};
 const start=i=>{const x=sections[i];return x.source==='replay'?replayMachine(x.stage,x.rec):new Machine(x.stage);};
 c.machine=start(0);
 c.label=()=>{const x=sections[c.index];return 'Section '+(c.index+1)+'/'+sections.length+' · '+x.stage.name+' · '+(x.source==='replay'?'your best run':'authored showcase (not your run)');};
 c.tick=()=>{
  if(c.done)return null;
  const x=sections[c.index],m=c.machine;
  if(x.source==='replay'){
   while(c.cursor<x.rec.events.length&&x.rec.events[c.cursor][0]===c.step)applyInput(m,x.rec.events[c.cursor++][1]);
   // A recording that no longer reaches the finish falls back to the authored player.
   if(c.step>x.rec.steps+120){x.source='authored';x.fellBack=true;}
  }else autoPlay(m);
  m.tick(STEP);c.step++;
  if(c.step>60*240&&m.mode!=='won'){c.done=true;return 'stuck';}
  if(m.mode!=='won')return null;
  if(c.index===sections.length-1){c.done=true;return 'done';}
  c.index++;c.step=0;c.cursor=0;
  c.machine=start(c.index);
  return 'handoff';
 };
 return c;
}
