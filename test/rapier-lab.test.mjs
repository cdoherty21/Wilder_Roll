import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRollingLab,STEP,ramp,incline,radius} from '../src/rapier-lab.ts';
test('Rapier marble touches the ramp, rolls and reaches the finish without crossing the surface',async()=>{
 const lab=await makeRollingLab();
 try{
  let s=lab.state(),rotated=false;
  while(!s.finished&&s.time<12){
   lab.step(STEP);s=lab.state();rotated||=Math.abs(s.rotation.z)>.2;
   const top=ramp.y+s.position.x*Math.tan(incline)+ramp.halfHeight/Math.cos(incline);
   assert.ok(s.position.y>top+radius-.10);
  }
  assert.ok(s.finished);assert.ok(rotated);
  assert.ok(s.time>1&&s.time<12);
 }finally{lab.dispose();}
});
test('fixed simulation step makes two frame cadences match; braking reduces progress',async()=>{
 const lab=await makeRollingLab();
 try{
  for(let i=0;i<120;i++)lab.step(1/60);
  const a=lab.state();
  lab.reset();for(let i=0;i<60;i++)lab.step(1/30);
  const b=lab.state();assert.deepEqual(a,b);
  lab.reset();for(let i=0;i<120;i++)lab.step(1/60,true);
  const c=lab.state();assert.ok(c.position.x<a.position.x-1);
 }finally{lab.dispose();}
});
