import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {campaigns} from '../dist/campaign-data.mjs';
import {autoPlay} from '../dist/autoplay.mjs';
import {Machine} from '../dist/drive.mjs';
import {sectionDepth,cradleView} from '../dist/passage.mjs';
import {chamber} from '../dist/gallery-scene.mjs';
import {spine,bearing} from '../dist/terrain.mjs';

for(const c of Object.values(campaigns)){
 test(c.key+' interior is traversable and keeps the marble in frame',()=>{
  const s=c.stages[3],m=new Machine(s),cam=new T.PerspectiveCamera(39,.45,1,35000);
  for(let f=0;f<5000&&!m.inside;f++){autoPlay(m);m.tick(1/60);}
  const b=m.inside;
  assert.ok(b);
  const group=new T.Group(),draw=chamber(b,group);
  const ray=new T.Raycaster();
  let closest=Infinity,blocked=0;
  for(let f=0;f<2000&&m.inside;f++){
   const sweep=Math.sin(Math.PI*m.axis.x),view=c.key==='tree'?cradleView(m.axis.x):null;
   const yaw=bearing(c.key,s.paths[3].at(-1))+(view?.offset??(.1+.66*sweep)),pitch=view?.pitch??(.21+.34*sweep);
   const target=new T.Vector3(...m.pos);
   const dist=view?.distance??(70/cam.aspect+46*sweep);
   cam.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(target);
   cam.near=sectionDepth(b,m.axis.x,dist);cam.updateProjectionMatrix();
   cam.lookAt(target);cam.updateMatrixWorld();
   const dest=new T.Vector3(...m.pos),screen=dest.clone().project(cam);
   assert.ok(Math.abs(screen.x)<.85&&Math.abs(screen.y)<.85);
   const [x,z]=spine(c.key,dest.y);
   closest=Math.min(closest,Math.hypot(dest.x-x,dest.z-z));
   draw(m);group.updateMatrixWorld();
   ray.near=cam.near+1e-6;ray.far=cam.position.distanceTo(dest)-1.9;
   ray.set(cam.position,dest.sub(cam.position).normalize());
   if(ray.intersectObject(group,true).some(h=>!h.object.material.transparent))blocked++;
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

import {currents} from '../dist/currents.mjs';
test('ambient flocks move, respond to the clutch and settle under reduced motion',()=>{
 for(const c of Object.values(campaigns)){
  const root=new T.Group(),draw=currents(root,c.key);
  const frame=(t,down,reduced=false)=>{
   draw(t,null,{down},reduced);
   return root.children[0].instanceMatrix.array.slice();
  };
  const first=frame(1,false),next=frame(2,false);
  assert.notDeepEqual(first,next);
  const still=frame(3,true,true);
  assert.deepEqual(still,frame(4,false,true));
  const response=frame(5,true);
  assert.ok(response.every(Number.isFinite));
  const baseline=new T.Group();currents(baseline,c.key)(5,null,{down:false},false);
  assert.notDeepEqual(response,baseline.children[0].instanceMatrix.array);
 }
});

test('the redwood cradle crosses the trunk without clipping and rejects blind tapping',()=>{
 const s=campaigns.tree.stages[3],b=s.gates[3].bore;
 const p=b.curve.getPointAt(.5),[x,z]=spine('tree',p.y);
 assert.ok(Math.hypot(p.x-x,p.z-z)<18);
 for(const interval of [3,6,9,12,18,24,30,60,1000]){
  const r=new Machine(s);r.mode='gate';r.segment=3;r.axis.x=0;
  for(let i=0;i<1000&&r.inside;i++){
   assert.equal(sectionDepth(b,r.axis.x,160),1);
   if(i%(interval*2)<interval)r.press();else r.release();
   r.tick(1/60);
  }
  assert.equal(r.mode,'fall','half-cycle '+interval);
 }
});
