import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {campaigns,STEP,BASE} from '../dist/campaign-data.mjs';
import {buildBiome} from '../dist/campaign-scene.mjs';
import {mapDistance,trackingPoint,bearing,ground} from '../dist/terrain.mjs';
for(const [key,c] of Object.entries(campaigns)){
 test(key+' has ground below every side of the base and continuous upward landings',()=>{
  const floor=ground(key);
  for(let i=0;i<36;i++){
   const a=i*Math.PI/18;
   const ray=new T.Raycaster(new T.Vector3(Math.sin(a)*170,100,Math.cos(a)*170),new T.Vector3(0,-1,0));
   const [hit]=ray.intersectObject(floor);
   assert.ok(hit&&hit.point.y>=-1&&hit.point.y<5);
  }
  const view=new T.PerspectiveCamera(39,.6,1,15000),focus=new T.Vector3(0,BASE+STEP*4.72,0);
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   view.position.set(Math.sin(a)*Math.cos(.18),Math.sin(.18),Math.cos(a)*Math.cos(.18)).multiplyScalar(mapDistance(key,.6)).add(focus);
   view.lookAt(focus);view.updateMatrixWorld();
   for(const p of [[-220,0,0],[220,0,0],[0,0,-220],[0,0,220],...c.stages.map(s=>s.end)]){
    const v=new T.Vector3(...p).project(view);assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1);
   }
  }
  c.stages.forEach((s,i)=>{
   assert.ok(s.end[1]>s.start[1]);
   if(i)assert.ok(new T.Vector3(...s.start).distanceTo(new T.Vector3(...c.stages[i-1].end))<1e-6);
  });
 });
 test(key+' terrain leaves the follow camera sightlines clear',()=>{
  const world=buildBiome(key).S;world.updateMatrixWorld();
  const ray=new T.Raycaster();
  for(const s of c.stages)for(const pos of s.paths.flat()){
   const [cx,cz]=trackingPoint(key,pos),a=bearing(key,pos)+.08;
   const cam=new T.Vector3(cx+338*Math.cos(.17)*Math.sin(a),s.low+STEP*.43+(pos[1]-s.low-STEP*.5)*.74+338*Math.sin(.17),cz+338*Math.cos(.17)*Math.cos(a));
   const dest=new T.Vector3(...pos);
   ray.far=cam.distanceTo(dest)-1.95;ray.set(cam,dest.sub(cam).normalize());
   const hit=ray.intersectObjects(world.children.filter(o=>o.userData.terrain),true).find(o=>!o.object.material.transparent);
   assert.ok(!hit,s.name+' blocked at '+pos);
  }
 });
}
