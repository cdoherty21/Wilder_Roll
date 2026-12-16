import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {campaigns} from '../dist/campaign-data.mjs';
import {LANDMARKS,buildLandmarks} from '../dist/landmarks.mjs';
import {sculpt} from '../dist/relief.mjs';
import {spine} from '../dist/terrain.mjs';

for(const key of ['tree','peak','reef']){
 const L=buildLandmarks(key,campaigns[key],new T.Group());
 test(key+' has a landmark for every level, and every one is placed',()=>{
  assert.equal(LANDMARKS[key].length,10);
  assert.deepEqual([...new Set(L.marks.map(m=>m.i))].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9]);
  for(const m of L.marks)for(const v of m.g.position.toArray())assert.ok(Number.isFinite(v),m.name);
 });
 if(key!=='tree')test(key+' journey levels carry their landmark names',()=>{
  campaigns[key].stages.forEach((s,i)=>assert.equal(s.name,LANDMARKS[key][i]));
 });
 if(key!=='tree')test(key+' landmarks are set into the sculpted face, not floating',()=>{
  const F=sculpt(key,campaigns[key]);
  for(const m of L.marks){
   if(m.name==='The Whale Passage')continue;
   const p=m.g.position,[cx,cz]=spine(key,p.y),r=Math.hypot(p.x-cx,p.z-cz);
   assert.ok(r<=F.rAt(m.g.rotation.y,p.y)+.5,m.name+' stands proud of the rock');
  }
 });
 test(key+' landmarks wake when their level is cleared',()=>{
  L.setProgress(i=>i===2);
  for(let f=0;f<400;f++)L.update(f/60,null,null);
  for(const m of L.marks){
   if(m.i===2)assert.ok(m.wake>.99,m.name);else assert.equal(m.wake,0,m.name);
  }
  L.setProgress(()=>false);
  const s={index:4},run={mode:'won'};
  for(let f=0;f<400;f++)L.update(f/60,s,run);
  assert.ok(L.marks.find(m=>m.i===4).wake>.99);
 });
}
