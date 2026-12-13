import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../dist/campaign-data.mjs';
import {Machine} from '../dist/drive.mjs';
import {buildBiome} from '../dist/campaign-scene.mjs';
import {PerspectiveCamera} from '../dist/vendor/three.module.min.js';
global.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
const camera=new PerspectiveCamera();
function play(r){
 if(r.approaching){r.press();return;}
 if(r.mode!=='gate'){r.release();return;}
 if(r.waiting){r.release();return;}
 const x=r.phase;
 switch(r.gate.drive){
 case 'wheel':if(r.window){r.press();r.release()}break;
 case 'balance':case 'pump':case 'lift':if(x<.5)r.press();else r.release();break;
 case 'tap':case 'catch':
 if(r.flight?(!r.flight.caught&&x>.7):r.window){r.press();r.release()}break;

 }
}
for(const c of Object.values(campaigns)){
 const biome=buildBiome(c.key);
 for(const s of c.stages)test(s.id+' shared controls and scene',()=>{
  const r=new Machine(s),vis=biome.activate(s);
  r.press();r.tick(.025);assert.ok(r.axes.every(a=>a.x>0&&a.pulse>0));r.release();
  for(let i=0;i<3600&&r.mode!=='won';i++){
   play(r);r.tick(.025);
   if(i%8===0)biome.update(s,r,vis,i*.025,camera);
   assert.ok(r.pos.every(Number.isFinite));
   assert.notEqual(r.mode,'fall',r.reason);
  }
  assert.equal(r.mode,'won',r.gate?.kind);assert.deepEqual(r.pos,s.end);
 });
}
test('missed catch drops the marble and permits retry',()=>{
 const r=new Machine(campaigns.peak.stages[4]);r.press();r.release();
 for(let i=0;i<500&&!r.window;i++)r.tick(.02);
 r.press();r.release();
 for(let i=0;i<300&&r.mode!=='lost';i++)r.tick(.02);
 assert.equal(r.mode,'lost');r.press();assert.equal(r.mode,'travel');
});
import {carrier,launchPath} from '../dist/drive.mjs';
test('carriers meet rails, jumps descend and star targets reward clean runs',()=>{
 for(const c of Object.values(campaigns))for(const s of c.stages){
  s.gates.forEach((g,i)=>{
   const p=s.paths[i].at(-1),q=s.paths[i+1][0];
   for(const [x,expected] of [[0,p],[.5,q]])assert.ok(carrier(p,g,x).every((v,k)=>Math.abs(v-expected[k])<1e-6));
   assert.ok(launchPath(p,q,.99)[1]>q[1]);
  });
  const r=new Machine(s);r.mode='won';r.elapsed=r.target;
  assert.equal(r.stars,3);r.elapsed+=.1;assert.equal(r.stars,2);
  r.usedCheckpoint=true;assert.equal(r.stars,1);
 }
});
test('wheel runs before launch, boards automatically and offers another turn',()=>{
 const r=new Machine(campaigns.tree.stages[1]);
 r.tick(.04);const x=r.phase;assert.ok(x>0);
 r.press();r.release();assert.equal(r.phase,x);
 for(let i=0;i<300&&!r.window;i++)r.tick(.02);
 assert.ok(r.boarded&&r.window);
 for(let i=0;i<60;i++)r.tick(r.gate.period/60);
 assert.ok(r.boarded&&r.mode==='gate');
 for(let i=0;i<150&&!r.window;i++)r.tick(.02);
 r.press();assert.equal(r.segment,1);
});
test('a pre-raised bucket returns to collect the marble before lifting',()=>{
 const r=new Machine(campaigns.peak.stages[0]);r.press();
 while(r.mode==='travel')r.tick(.025);
 assert.ok(r.waiting);r.release();
 for(let i=0;i<60;i++)r.tick(.025);
 assert.ok(!r.waiting);assert.deepEqual(r.pos,r.cfg.paths[0].at(-1));
 r.press();for(let i=0;i<60&&!r.window;i++)r.tick(.025);
 r.release();assert.equal(r.segment,1);
});
test('a closed striped gate stops the marble in every biome',()=>{
 for(const c of Object.values(campaigns)){
  const r=new Machine(c.stages[3]);r.press();r.release();
  for(let i=0;i<1500&&!r.approaching;i++){play(r);r.tick(.02);}
  assert.ok(r.approaching);r.release();
  for(let i=0;i<160&&r.mode==='travel';i++)r.tick(.02);
  assert.equal(r.mode,'fall');assert.match(r.reason,/arch/);
 }
});
import {horizon} from '../dist/horizon.mjs';
test('each panorama covers a full orbit and restores depth for the marble machine',()=>{
 for(const key of Object.keys(campaigns)){
  const draw=horizon(key),eye=new PerspectiveCamera();let cleared=0;
  const renderer={clear(){},clearDepth(){cleared++},render(scene,cam){
   scene.updateMatrixWorld();
   assert.ok(cam.quaternion.equals(eye.quaternion));
   scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }};
  for(let i=0;i<=24;i++){
   eye.rotation.y=i*Math.PI/12;eye.position.set(Math.sin(eye.rotation.y)*280,i*60,Math.cos(eye.rotation.y)*280);
   draw(renderer,eye,i,i/24);
  }
  assert.equal(cleared,25);
 }
});
test('the visible launcher gap determines whether the marble fits',()=>{
 const s=campaigns.tree.stages[0],world=buildBiome('tree'),view=world.activate(s);
 assert.ok(!('cue' in view));
 for(const phase of [.04,.25,.41,.5,.59,.83]){
  const r=new Machine(s);r.press();r.release();
  for(let j=0;j<250&&r.mode==='travel';j++)r.tick(.025);
  r.axis.x=phase;
  world.update(s,r,view,0,camera);
  const [left,right]=view.gates[0].jaws;
  const fits=right.position.x-left.position.x>=3.8;
  r.press();
  assert.equal(!!r.flight,fits);
  assert.equal(r.mode==='fall',!fits);
 }
});
test('a second press unfolds the landing during a catch',()=>{
 const s=campaigns.peak.stages[4],world=buildBiome('peak'),view=world.activate(s);
 const r=new Machine(s);r.press();r.release();
 for(let i=0;i<500&&!r.window;i++)r.tick(.02);
 r.press();r.release();r.tick(.05);world.update(s,r,view,0,camera);
 const leaf=view.gates[0].catcher.children[0];
 assert.ok(Math.abs(leaf.rotation.z)>1);
 r.press();r.release();world.update(s,r,view,0,camera);
 assert.equal(Math.abs(leaf.rotation.z),0);
 for(let i=0;i<20;i++)r.tick(.05);
 assert.equal(r.segment,1);
});
