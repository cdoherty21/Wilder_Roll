import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../dist/campaign-data.mjs';
import {Machine} from '../dist/drive.mjs';
import {autoPlay} from '../dist/autoplay.mjs';
import {climbStatus,Climb,loadClimbRecords,recordClimb,CLIMB_KEY,REPLAY_KEY,Recorder,storeReplay,loadReplays,replayMachine,applyInput,createCinematic,STEP,signature} from '../dist/climb.mjs';
import {isFreeLevel} from '../dist/store.mjs';

const memory=(init={})=>{const m=new Map(Object.entries(init));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m,snapshot:()=>JSON.stringify([...m.entries()].sort())};};
const biomes=Object.keys(campaigns);
const clears=(stages,n)=>Object.fromEntries(stages.slice(0,n).map(s=>[s.id,{done:true,stars:2,best:30}]));
const freeOnly=i=>isFreeLevel(i);
const near=(a,b,msg)=>assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-6),msg+' '+a+' vs '+b);

test('Full Biome Run unlocks only after all 10 levels of that biome are cleared',()=>{
 for(const k of biomes){
  const st=campaigns[k].stages;
  assert.equal(climbStatus(st,{}).unlocked,false);
  assert.equal(climbStatus(st,clears(st,9)).unlocked,false);
  assert.equal(climbStatus(st,clears(st,9)).cleared,9);
  assert.equal(climbStatus(st,clears(st,10)).unlocked,true);
  // Clears in another biome do not count.
  const other=campaigns[biomes.find(b=>b!==k)].stages;
  assert.equal(climbStatus(st,clears(other,10)).unlocked,false);
 }
});

test('old saves count: existing clears from before this update unlock the run',()=>{
 const st=campaigns.tree.stages;
 // The save format the game has always written (campaign-2): {id:{done,stars,best}}, some without best/stars.
 const old=Object.fromEntries(st.map((s,i)=>[s.id,i%2?{done:true}:{done:true,stars:1,best:44.2}]));
 const storage=memory({'smallwonders-campaign-2':JSON.stringify(old)});
 const saved=JSON.parse(storage.getItem('smallwonders-campaign-2'));
 assert.equal(climbStatus(st,saved).unlocked,true);
 // Not-done entries don't count.
 saved[st[4].id]={done:false};assert.equal(climbStatus(st,saved).unlocked,false);
 // No replays exist for old saves: Watch the Climb is the labelled authored showcase.
 const cine=createCinematic(st,loadReplays(storage));
 assert.ok(cine.sections.every(x=>x.source==='authored'));
 assert.match(cine.title,/authored demonstration, not your run/);
});

test('free versus paid: free-only owners cannot start a run that reaches paid sections',()=>{
 for(const k of biomes){
  const st=campaigns[k].stages;
  const s=climbStatus(st,clears(st,10),freeOnly);
  assert.equal(s.allCleared,true);assert.equal(s.needsFullGame,true);assert.equal(s.unlocked,false);
  assert.throws(()=>new Climb(st,{canPlay:freeOnly}),/full game/);
  assert.doesNotThrow(()=>new Climb(st,{canPlay:()=>true}));
 }
});

test('sections hand off continuously: each level ends exactly where the next begins',()=>{
 for(const k of biomes){
  const st=campaigns[k].stages;
  for(let i=0;i<st.length-1;i++)near(st[i].end,st[i+1].start,`${st[i].id} -> ${st[i+1].id}`);
 }
});

test('a clean Full Biome Run: one clock, nine direct handoffs, no menu between sections',()=>{
 const st=campaigns.tree.stages,c=new Climb(st);
 c.press();c.release();
 let steps=0;const seen=[];
 while(c.mode!=='done'&&steps<60*900){
  autoPlay(c.machine);assert.notEqual(c.machine.mode,'lost');
  const ev=c.tick(STEP);steps++;
  if(ev==='handoff'){
   seen.push(c.index);
   near(c.lastHandoff.from,c.lastHandoff.to,'marble continues from the same point');
   assert.equal(c.machine.mode,'travel','next section is already rolling');
  }
 }
 assert.equal(c.mode,'done');assert.equal(c.handoffs,9);assert.deepEqual(seen,[1,2,3,4,5,6,7,8,9]);
 assert.equal(c.assisted,false);assert.equal(c.splits.length,10);
 assert.ok(Math.abs(c.time-steps*STEP)<1e-6,'single running timer');
 for(let i=1;i<10;i++)assert.ok(c.splits[i]>c.splits[i-1]);
});

test('quick section retry marks the run assisted; restart from the bottom is clean again',()=>{
 const st=campaigns.reef.stages,c=new Climb(st);c.press();c.release();
 while(c.index<2){autoPlay(c.machine);c.tick(STEP);}
 const before=c.time;
 c.machine.fail('test fall');for(let i=0;i<600&&!c.lost;i++)c.tick(STEP);
 assert.ok(c.lost);
 c.press();   // the quick retry
 assert.equal(c.index,2);assert.equal(c.assisted,true);assert.equal(c.sectionRetries,1);
 assert.equal(c.machine.mode,'travel');assert.ok(c.time>=before,'clock keeps running through a retry');
 c.restart();
 assert.equal(c.index,0);assert.equal(c.time,0);assert.equal(c.assisted,false);assert.equal(c.mode,'ready');
});

test('records are separate from level times, and an assisted run never replaces a clean record',()=>{
 const storage=memory({'smallwonders-campaign-2':'{"tree-1":{"done":true,"best":9.6}}'});
 const rec=loadClimbRecords(storage);
 assert.deepEqual(recordClimb(rec,'tree',{time:300,assisted:false},storage),{kind:'clean',better:true});
 assert.deepEqual(recordClimb(rec,'tree',{time:250,assisted:true},storage),{kind:'assisted',better:true});
 assert.equal(loadClimbRecords(storage).tree.clean.time,300,'assisted 250 did not replace clean 300');
 assert.deepEqual(recordClimb(rec,'tree',{time:320,assisted:false},storage),{kind:'clean',better:false});
 assert.deepEqual(recordClimb(rec,'tree',{time:290,assisted:false},storage),{kind:'clean',better:true});
 const back=loadClimbRecords(storage);
 assert.deepEqual(back.tree,{clean:{time:290},assisted:{time:250}});
 assert.equal(back.reef,undefined);
 assert.notEqual(CLIMB_KEY,'smallwonders-campaign-2');
 assert.equal(storage.getItem('smallwonders-campaign-2'),'{"tree-1":{"done":true,"best":9.6}}','level times untouched');
});

// Record the authored player's inputs exactly as the game records a person's.
function recordLevel(stage,{failFirst=false}={}){
 const m=new Machine(stage),rec=new Recorder(stage);
 const press=m.press.bind(m),release=m.release.bind(m);
 m.press=()=>{if(m.mode==='ready'||(m.mode==='lost'&&!m.checkpoint))rec.restart(m.axes);rec.input('p');press();};
 m.release=(cancel=false)=>{if(m.down)rec.input(cancel?'c':'r');release(cancel);};
 let failed=!failFirst;
 for(let i=0;i<60*300&&m.mode!=='won';i++){
  if(!failed&&m.mode==='gate'){m.fail('forced');failed=true;}
  autoPlay(m);m.tick(STEP);rec.tick();
 }
 return {m,rec};
}

test('recorded inputs replay to the same finish, including after a failed first attempt',()=>{
 for(const s of [campaigns.tree.stages[0],campaigns.tree.stages[2],campaigns.reef.stages[2],campaigns.peak.stages[0],campaigns.peak.stages[6]]){
  for(const failFirst of [false,true]){
   const {m,rec}=recordLevel(s,{failFirst});assert.equal(m.mode,'won',s.id);
   const data=JSON.parse(JSON.stringify(rec.toJSON(m.elapsed,m.routeTaken)));
   const r=replayMachine(s,data);let cursor=0;
   for(let step=0;step<=data.steps+5&&r.mode!=='won';step++){
    while(cursor<data.events.length&&data.events[cursor][0]===step)applyInput(r,data.events[cursor++][1]);
    r.tick(STEP);
   }
   assert.equal(r.mode,'won',s.id+' replay');assert.ok(Math.abs(r.elapsed-m.elapsed)<1e-9,s.id);assert.deepEqual(r.pos,m.pos);
  }
 }
});

test('only the fastest clean clear is kept as a replay; checkpoint runs are not',()=>{
 const storage=memory(),reps=loadReplays(storage),s=campaigns.tree.stages[0];
 const {m,rec}=recordLevel(s);
 assert.equal(storeReplay(reps,s,rec,{elapsed:m.elapsed,usedCheckpoint:true},storage),false);
 assert.equal(storeReplay(reps,s,rec,{elapsed:m.elapsed,usedCheckpoint:false},storage),true);
 assert.equal(storeReplay(reps,s,rec,{elapsed:m.elapsed+1,usedCheckpoint:false},storage),false);
 assert.equal(loadReplays(storage)[s.id].sig,signature(s));
 assert.ok(storage.getItem(REPLAY_KEY));
});

test('Watch the Climb replays real recordings, labels authored sections, and never mutates saves',()=>{
 const st=campaigns.tree.stages;
 const reps={};
 for(const i of [0,2,5]){const {m,rec}=recordLevel(st[i]);reps[st[i].id]=JSON.parse(JSON.stringify(rec.toJSON(m.elapsed,m.routeTaken)));}
 reps[st[7].id]={...reps[st[5].id],sig:'stale'};   // a recording from a changed level is ignored
 const before={'smallwonders-campaign-2':JSON.stringify(clears(st,10)),[CLIMB_KEY]:'{"tree":{"clean":{"time":400},"assisted":null}}',
  [REPLAY_KEY]:JSON.stringify(reps),'wilderroll-cosmetics-1':'{"unlocked":["heartwood"],"equipped":"heartwood","secretSeen":true}'};
 const storage=memory(before),snap=storage.snapshot();
 const saveSpy=globalThis.localStorage;globalThis.localStorage=storage;
 try{
  const c=createCinematic(st,loadReplays(storage));
  assert.deepEqual(c.sections.map(x=>x.source),['replay','authored','replay','authored','authored','replay','authored','authored','authored','authored']);
  assert.match(c.title,/authored sections/);
  assert.match(c.label(),/your best run/);
  let ev,steps=0,handoffs=0;const labels=new Set();
  while(!c.done&&steps<60*900){ev=c.tick();steps++;if(ev==='handoff'){handoffs++;labels.add(c.label());}}
  assert.equal(ev,'done');assert.equal(handoffs,9);
  assert.ok([...labels].some(l=>/authored showcase \(not your run\)/.test(l)));
  assert.ok(c.sections.every(x=>!x.fellBack),'valid recordings stayed in sync');
 }finally{globalThis.localStorage=saveSpy;}
 assert.equal(storage.snapshot(),snap,'no progress, records or collectibles changed');
});
