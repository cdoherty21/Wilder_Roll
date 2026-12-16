import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaigns,SHORTCUT_LEVELS} from '../dist/campaign-data.mjs';
import {Machine,CLUTCH,leapPath,leapStart} from '../dist/drive.mjs';
import {play} from './helpers/showbot.mjs';

const DT=1/60;
const shortcutsOf=s=>s.gates.map((g,j)=>g.shortcut?j:-1).filter(j=>j>=0);
// Plays with the authored player until the marble sits on the shortcut lift.
function reachShortcut(s,j){
 const r=new Machine(s);
 for(let i=0;i<60*120;i++){
  if(r.mode==='gate'&&r.segment===j&&r.boarded)return r;
  play(r);r.tick(DT);
  assert.notEqual(r.mode,'fall',r.reason);
 }
 throw new Error('never reached shortcut '+s.id);
}
function finish(r){
 for(let i=0;i<60*200&&r.mode!=='won';i++){play(r);r.tick(DT);assert.notEqual(r.mode,'fall',r.reason+' at '+r.segment);}
 assert.equal(r.mode,'won');
}

test('every biome has at least three risky shortcuts',()=>{
 for(const c of Object.values(campaigns)){
  const n=c.stages.reduce((t,s)=>t+shortcutsOf(s).length,0);
  assert.ok(n>=3,c.key+' has '+n);
  for(const s of c.stages)for(const j of shortcutsOf(s)){
   const g=s.gates[j];
   assert.ok(SHORTCUT_LEVELS.includes(s.index));
   assert.ok(['lift','pump','balance'].includes(g.drive));
   assert.ok(j+1<s.gates.length-1,'never skips the finale');
   assert.ok(!g.bore&&!s.gates[j+1].bore);
   assert.ok(g.shortcut.zone[0]>g.good[1]+.03,'a gap of danger separates the safe band from the shortcut');
   assert.ok(g.shortcut.zone[1]<.76,'the zone ends before the overshoot');
  }
 }
});

for(const c of Object.values(campaigns))for(const s of c.stages)for(const j of shortcutsOf(s)){
 test(s.id+' shortcut leaps over the next station and the level still finishes',()=>{
  const r=reachShortcut(s,j),z=s.gates[j].shortcut.zone;
  r.press();
  for(let i=0;i<600&&r.phase<(z[0]+z[1])/2;i++){r.tick(DT);assert.equal(r.mode,'gate',r.reason);}
  assert.ok(r.inShortcut);
  const before=r.elapsed;r.release();
  assert.equal(r.mode,'leap');assert.deepEqual(r.leaps,[j]);
  for(let i=0;i<200&&r.mode==='leap';i++){r.tick(DT);assert.ok(r.pos.every(Number.isFinite));}
  assert.equal(r.mode,'travel');assert.equal(r.segment,j+2);
  assert.ok(r.elapsed>before);
  finish(r);
 });
}

test('releasing between the lit band and the shortcut ring still falls',()=>{
 const s=campaigns.peak.stages[4],j=shortcutsOf(s)[0],g=s.gates[j];
 const r=reachShortcut(s,j);r.press();
 const gap=(g.good[1]+g.shortcut.zone[0])/2;
 for(let i=0;i<600&&r.phase<gap;i++)r.tick(DT);
 assert.ok(!r.window&&!r.inShortcut);r.release();assert.equal(r.mode,'fall');
});

test('holding past the shortcut ring overshoots',()=>{
 const s=campaigns.tree.stages[4],j=shortcutsOf(s)[0];
 const r=reachShortcut(s,j);r.press();
 for(let i=0;i<600&&r.mode==='gate';i++)r.tick(DT);
 assert.equal(r.mode,'fall');assert.equal(r.reason,'Overshoot');
});

test('leaps arc above both ends and start at the gold ring',()=>{
 for(const c of Object.values(campaigns))for(const s of c.stages)for(const j of shortcutsOf(s)){
  const a=leapStart(s,j),b=s.paths[j+2][0],mid=leapPath(a,b,.5);
  assert.ok(mid[1]>Math.max(a[1],b[1])+10);
  assert.ok(leapPath(a,b,1).every((v,k)=>Math.abs(v-b[k])<1e-9));
 }
});

test('the clutch flywheel speeds the marble while rolling and builds strain',()=>{
 const s=campaigns.tree.stages[0];
 const free=new Machine(s),held=new Machine(s);
 free.press();free.release();held.press();
 let tf=0,th=0;
 for(let i=0;i<600&&free.mode==='travel';i++){free.tick(DT);tf++;}
 for(let i=0;i<600&&held.mode==='travel';i++){held.tick(DT);th++;}
 assert.ok(th<tf*.85,'boosted '+th+' vs '+tf);
 assert.ok(held.strain>.2&&held.strain<1);
 held.release();for(let i=0;i<200;i++)held.tick(DT);
 assert.equal(held.strain,0,'strain cools off the clutch');
});

test('an overheated clutch slips and cannot hold an arch open',()=>{
 const s=campaigns.tree.stages[4],k=s.shutters.findIndex(Boolean);
 assert.ok(k>0);
 const r=new Machine(s);
 // Ride to the arched segment with the authored player, then force full strain.
 for(let i=0;i<60*120&&!(r.mode==='travel'&&r.segment===k);i++){play(r);r.tick(DT);}
 if(!r.down)r.press();
 r.strain=.999;
 for(let i=0;i<600&&r.mode==='travel';i++)r.tick(DT);
 assert.ok(r.overheated||r.mode==='fall');
 assert.equal(r.mode,'fall');assert.equal(r.reason,'Clutch slipped');
 assert.ok(CLUTCH.fill>2);
});
