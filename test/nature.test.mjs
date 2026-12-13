import { test } from 'node:test';
import assert from 'node:assert/strict';
import {Run,levels} from '../dist/trail.mjs';
const until=(r,cond)=>{for(let i=0;i<2000&&!cond();i++)r.tick(.01);assert.ok(cond(),'state did not resolve');};
for(const [name, level] of Object.entries(levels)){
 test(name+' wins through all three mechanisms',()=>{
  const r=new Run(level);r.press();
  for(let i=0;i<level.gates.length;i++){
   until(r,()=>r.mode==='gate');assert.equal(r.segment,i);
   if(r.gate.type==='hold')r.press();
   until(r,()=>r.window);
   if(r.gate.type==='hold')r.release();else r.press();
  }
  until(r,()=>r.mode==='won');
  assert.deepEqual(r.pos,level.paths.at(-1).at(-1));
  assert.ok(r.elapsed>0);
 });
 test(name+' misses and retries without carrying progress',()=>{
  const r=new Run(level);r.press();until(r,()=>r.mode==='gate');r.press();
  if(r.gate.type==='hold')r.release();
  assert.equal(r.mode,'fall');until(r,()=>r.mode==='lost');
  r.press();assert.equal(r.mode,'travel');assert.equal(r.segment,0);assert.equal(r.elapsed,0);
 });
}

for(const [name,level] of Object.entries(levels)){
 test(name+' resumes at the halfway checkpoint',()=>{
  const r=new Run(level);r.press();
  for(let i=0;i<3;i++){
   until(r,()=>r.mode==='gate');
   if(r.gate.type==='hold')r.press();
   until(r,()=>r.window);
   if(r.gate.type==='hold')r.release();else r.press();
  }
  until(r,()=>r.mode==='gate');
  if(r.gate.type==='hold'){r.press();r.release();}else r.press();
  assert.equal(r.mode,'fall');until(r,()=>r.mode==='lost');
  r.press();assert.equal(r.segment,3);assert.equal(r.mode,'travel');assert.equal(r.usedCheckpoint,true);
  r.reset();assert.equal(r.checkpoint,0);assert.equal(r.usedCheckpoint,false);
 });
}

import {climb} from '../dist/trail.mjs';
for(const key of Object.keys(levels)){
 test(key+' climbs continuously from base to summit',()=>{
  let end;
  for(let i=0;i<3;i++){
   const cfg=climb(key,i),r=new Run(cfg);
   if(end)assert.deepEqual(r.pos,end);
   r.press();
   for(const g of cfg.gates){
    until(r,()=>r.mode==='gate');
    if(g.type==='hold')r.press();
    until(r,()=>r.phase>=.5);
    assert.ok(r.window);
    if(g.type==='hold')r.release();else r.press();
   }
   until(r,()=>r.mode==='won');
   end=r.pos;
   assert.ok(end[1]>cfg.paths[0][0][1]);
  }
 });
}
