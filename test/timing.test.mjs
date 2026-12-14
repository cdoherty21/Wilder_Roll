import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../dist/campaign-data.mjs';
import {Machine} from '../dist/drive.mjs';
import {autoPlay} from '../dist/autoplay.mjs';
import {createShowcase} from '../dist/showcase.mjs';

for(const frames of [6,9,10,11,12])test('input decisions spaced '+frames+' frames apart can clear every stage',()=>{
 for(const c of Object.values(campaigns))for(const stage of c.stages){
  const r=new Machine(stage);
  // Keep a tap down for at least 100 ms, even when the replay player
  // requests a press and release in the same simulation frame.
  const release=r.release.bind(r);
  let held=0,pending=false;
  r.release=()=>{if(r.down&&held<6)pending=true;else release();};
  for(let f=0;f<9000&&r.mode!=='won';f++){
   held=r.down?held+1:0;
   if(pending&&held>=6){release();pending=false;}
   if(f%frames===0)autoPlay(r);
   r.tick(1/60);
   assert.notEqual(r.mode,'fall',stage.id+' '+r.segment+' '+r.reason);
  }
  assert.equal(r.mode,'won',stage.id+' '+r.showType);
 }
});

test('the mill and tidal bloom each need a second impulse at the transfer',()=>{
 for(const s of [campaigns.peak.stages[3],campaigns.reef.stages[0]]){
  const c=createShowcase(s);
  while(c.phase<.8)c.tick(1/60);
  c.press();
  for(let i=0;i<240;i++)c.tick(1/60);
  assert.equal(c.x,.5);assert.equal(c.result,null);c.release();
  while(c.phase<.8)c.tick(1/60);
  c.press();for(let i=0;i<100;i++)c.tick(1/60);
  assert.equal(c.result,'pass');
 }
});
