import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {campaigns} from '../dist/campaign-data.mjs';
import {autoPlay} from '../dist/autoplay.mjs';
import {Machine} from '../dist/drive.mjs';
import {passageCamera} from '../dist/passage.mjs';
import {chamber} from '../dist/gallery-scene.mjs';
import {spine} from '../dist/terrain.mjs';

for(const c of Object.values(campaigns)){
 test(c.key+' interior is traversable and keeps the marble in frame',()=>{
  const s=c.stages[3],m=new Machine(s),cam=new T.PerspectiveCamera(39,.45,1,35000);
  for(let f=0;f<5000&&!m.inside;f++){autoPlay(m);m.tick(1/60);}
  const b=m.inside;
  assert.ok(b);
  const group=new T.Group(),draw=chamber(b,group);
  const ray=new T.Raycaster();ray.layers.set(2);
  let closest=Infinity,blocked=0;
  for(let f=0;f<2000&&m.inside;f++){
   passageCamera(cam,b,m.axis.x);cam.updateMatrixWorld();
   const dest=new T.Vector3(...m.pos),screen=dest.clone().project(cam);
   assert.ok(Math.abs(screen.x)<.85&&Math.abs(screen.y)<.85);
   const [x,z]=spine(c.key,dest.y);
   closest=Math.min(closest,Math.hypot(dest.x-x,dest.z-z));
   if(f%6===0){
    draw(m);group.updateMatrixWorld();
    ray.far=cam.position.distanceTo(dest)-1.9;
    ray.set(cam.position,dest.sub(cam.position).normalize());
    if(ray.intersectObject(group,true).some(h=>!h.object.material.transparent))blocked++;
   }
   autoPlay(m);m.tick(1/60);
  }
  assert.equal(m.segment,4);
  assert.ok(closest<170);
  assert.equal(blocked,0);
 });
 test(c.key+' every exterior catcher accepts a sustained launch or a timed second press',()=>{
  let count=0;
  for(const s of c.stages)for(const [i,g] of s.gates.slice(0,-1).entries()){
   if(g.drive!=='catch'||g.bore)continue;
   for(const split of [false,true]){
    const r=new Machine(s);r.segment=i;r.mode='gate';r.axis.x=.5;
    r.press();
    for(let j=0;j<60&&r.mode==='gate';j++){
     if(split&&j===6)r.release();
     if(split&&j===40){assert.equal(r.flight.caught,false);r.press();r.release();}
     r.tick(1/60);
    }
    assert.equal(r.segment,i+1);count++;
   }
  }
  assert.ok(count>0);
 });
}
