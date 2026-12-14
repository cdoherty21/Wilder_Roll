import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {campaigns} from '../dist/campaign-data.mjs';
import {Machine} from '../dist/drive.mjs';
import {autoPlay} from '../dist/autoplay.mjs';
import {bearing} from '../dist/terrain.mjs';
import {frameDistance} from '../dist/framing.mjs';

test('all thirty finale paths fit portrait and landscape cameras',()=>{
 const seen=new Set();
 for(const campaign of Object.values(campaigns))for(const s of campaign.stages){
  const r=new Machine(s);
  let cameras;
  for(let j=0;j<6000&&r.mode!=='won';j++){
   autoPlay(r);r.tick(.025);
   if(!r.showActive)continue;
   seen.add(s.id);
   if(!cameras){
    const sc=r.show.frame,p=sc.at(sc.D*.5,sc.H*.5+.09*sc.D,.09*sc.D);
    const a=bearing(s.key,p)+.1,b=.24,target=new T.Vector3(...p);target.y++;
    cameras=[.45,1,2].map(aspect=>{
     const cam=new T.PerspectiveCamera(39,aspect,1,35000);
     cam.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(frameDistance(sc,null,aspect)).add(target);
     cam.lookAt(target);cam.updateMatrixWorld();return cam;
    });
   }
   for(const cam of cameras){
    const {x,y}=new T.Vector3(...r.pos).project(cam);
    assert.ok(Math.abs(x)<.93&&Math.abs(y)<.88,s.id+' '+x+' '+y);
   }
  }
  assert.equal(r.mode,'won',s.id);
 }
 assert.equal(seen.size,30);
});
