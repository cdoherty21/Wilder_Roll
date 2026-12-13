import { test } from 'node:test';
import assert from 'node:assert/strict';
import { campaigns } from '../dist/campaign-data.mjs';
import { Run } from '../dist/trail.mjs';
const advance=(r,p)=>{for(let i=0;i<2000&&!p();i++)r.tick(.01);assert.ok(p());};
const close=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<.0001);
for(const b of Object.values(campaigns)){
 test(b.name+' is one connected bottom-to-top sequence',()=>{
  assert.equal(b.stages.length,10);
  assert.equal(new Set(b.stages.map(s=>s.name)).size,10);
  b.stages.forEach((s,i)=>{
   assert.ok(s.start[1]<s.end[1]);
   assert.ok(s.gates.length>=2);
   assert.equal(s.paths.length,s.gates.length+1);
   if(i<9)assert.ok(close(s.end,b.stages[i+1].start));
   for(const p of s.paths.flat())assert.ok(p.every(Number.isFinite));
  });
 });
 for(const s of b.stages)test(s.id+' launches, clears every gate, and reaches the marked exit',()=>{
  const r=new Run(s);r.press();assert.deepEqual(r.pos,s.start);
  for(const g of s.gates){advance(r,()=>r.mode==='gate');
   if(g.type==='hold')r.press();
   advance(r,()=>r.window);
   if(g.type==='hold')r.release();else r.press();
  }
  advance(r,()=>r.mode==='won');assert.deepEqual(r.pos,s.end);assert.ok(r.elapsed>5&&r.elapsed<60);
 });
 test(b.name+' final level resumes at its checkpoint after a dropped marble',()=>{
  const r=new Run(b.stages[9]);r.press();
  for(let i=0;i<r.cfg.checkpointAt;i++){advance(r,()=>r.mode==='gate');if(r.gate.type==='hold')r.press();advance(r,()=>r.window);if(r.gate.type==='hold')r.release();else r.press();}
  advance(r,()=>r.mode==='gate');
  if(r.gate.type==='hold'){r.press();r.release();}else r.press();
  advance(r,()=>r.mode==='lost');r.press();assert.equal(r.segment,r.cfg.checkpointAt);assert.ok(r.usedCheckpoint);
 });
}
