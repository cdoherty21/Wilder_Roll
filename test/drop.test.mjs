import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../dist/campaign-data.mjs';
import {Machine} from '../dist/drive.mjs';
import {PLINTH} from '../dist/drop.mjs';
import {autoPlay} from '../dist/autoplay.mjs';
import {dropScene} from '../dist/drop-scene.mjs';
import {Group} from '../dist/vendor/three.module.min.js';

for(const [key,c] of Object.entries(campaigns)){
 test(key+' falls reach the plinth, scale with height and resume at the level boundary',()=>{
  let duration=0;
  const scene=new Group(),draw=dropScene(key,scene);
  for(const stage of c.stages){
   const r=new Machine(stage);r.press();r.release();r.fail('test');
   assert.ok(r.drop.duration>duration);duration=r.drop.duration;
   assert.deepEqual(r.drop.at(0),stage.start);
   for(let i=0;i<300&&r.mode==='fall';i++){
    r.tick(1/60);draw(r,false);
    assert.ok(r.pos.every(Number.isFinite));
    assert.ok(r.pos[1]>=r.drop.ground-1e-6);
   }
   assert.equal(r.mode,'lost');
   assert.ok(Math.abs(r.pos[1]-r.drop.ground)<1e-6);
   assert.ok(Math.hypot(r.pos[0],r.pos[2])<PLINTH[key]);
   r.press();assert.deepEqual(r.pos,stage.start);assert.equal(r.mode,'travel');
   assert.equal(r.drop,null);
  }
 });
 test(key+' missed finale falls to the base and can be cleared after retry',()=>{
  const r=new Machine(c.stages[{tree:4,peak:8,reef:9}[key]]);
  for(let i=0;i<9000&&!r.showActive;i++){autoPlay(r);r.tick(1/60);}
  assert.ok(r.showActive);
  r.release();r.press();
  for(let i=0;i<240&&r.mode==='gate';i++)r.tick(1/60);
  assert.equal(r.mode,'fall');
  for(let i=0;i<300&&r.mode==='fall';i++)r.tick(1/60);
  assert.equal(r.mode,'lost');r.press();r.release();
  assert.equal(r.segment,r.cfg.checkpointAt);assert.equal(r.show,null);
  for(let i=0;i<9000&&r.mode!=='won';i++){autoPlay(r);r.tick(1/60);}
  assert.equal(r.mode,'won');
 });
}
