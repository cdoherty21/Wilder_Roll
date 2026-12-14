import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../src/campaign-data.mjs';
import {Machine} from '../src/drive.mjs';
import {autoPlay} from '../src/autoplay.mjs';
import {createShowcase} from '../src/showcase.mjs';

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

for(const stage of [campaigns.peak.stages[3],campaigns.reef.stages[0]])test(stage.name+' needs two charged releases, not taps or a held button',()=>{
 const c=createShowcase(stage),tick=n=>{for(let i=0;i<n;i++)c.tick(1/60);};
 c.press();tick(8);c.release();tick(80);assert.equal(c.x,0);
 c.press();tick(86);c.release();tick(110);assert.equal(c.x,.5);assert.equal(c.result,null);
 c.press();tick(240);assert.equal(c.result,null);c.release();tick(70);
 assert.equal(c.x,.5);assert.match(c.notice,/Overflow|Too high/);
 c.press();tick(c.type==='mill'?107:110);c.release();tick(100);
 assert.equal(c.result,'pass');assert.deepEqual(c.pos,c.frame.X);
});
