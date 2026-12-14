import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {campaigns} from '../dist/campaign-data.mjs';
import {Machine} from '../dist/drive.mjs';
import {autoPlay} from '../dist/autoplay.mjs';
import {bearing} from '../dist/terrain.mjs';
import {frameDistance} from '../dist/framing.mjs';
import {buildShowcase,updateShowcase} from '../dist/showcase-scene.mjs';
import {works,mechanism,route} from '../dist/kinetics.mjs';
for(const c of Object.values(campaigns))for(const s of c.stages){
 const r=new Machine(s);
 if(!works[r.showType])continue;
 test(works[r.showType][0]+' requires control and keeps the marble visible through the transfer',()=>{
  const root=new T.Group(),show=buildShowcase(s,root,{}),sc=show.frame;
  const p=sc.at(sc.D*.5,sc.H*.5+.09*sc.D,.09*sc.D),ray=new T.Raycaster(),a=bearing(s.key,p)+.1,b=.24;
  const cameras=[.45,1.85].map(aspect=>{
   const eye=new T.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
   eye.multiplyScalar(frameDistance(sc,null,aspect)).add(new T.Vector3(...p));eye.y++;return eye;
  });
  const held=mechanism(sc,r.showType);held.press();
  for(let i=0;i<540;i++)held.tick(1/60);
  assert.notEqual(held.result,'pass');
  for(const [x,point] of [[0,sc.G],[1,sc.X]]){
   const xyz=sc.at(...route(sc,r.showType,x));
   assert.ok(new T.Vector3(...xyz).distanceTo(new T.Vector3(...point))<1e-6);
  }
  let frames=0;
  for(let j=0;j<7000&&r.mode!=='won';j++){
   autoPlay(r);r.tick(1/60);if(!r.showActive)continue;
   frames++;updateShowcase(show,r,j/60);root.updateMatrixWorld();
   for(const cam of cameras){
    const dest=new T.Vector3(...r.pos);ray.far=cam.distanceTo(dest)-1.9;
    ray.set(cam,dest.sub(cam).normalize());
    const hit=ray.intersectObject(root,true).find(h=>!h.object.material.transparent);
    assert.ok(!hit,s.id+' blocked at '+r.show.x);
   }
  }
  assert.ok(frames>60);assert.equal(r.mode,'won');
 });
}
