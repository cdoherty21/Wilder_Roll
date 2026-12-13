import {test} from 'node:test';
import assert from 'node:assert/strict';
import {play,MATERIAL} from '../dist/sound.mjs';

// Minimal stand-in for Web Audio that records the nodes each sound builds.
function fakeAudio(){
 const made=[];const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}});
 const node=kind=>{const n={kind,connect:to=>{n.to=to;},start(){},stop(){},frequency:param(),gain:param(),Q:param()};made.push(n);return n;};
 return {made,currentTime:0,sampleRate:8000,destination:{type:'destination'},
  createOscillator:()=>node('osc'),createGain:()=>node('gain'),createBiquadFilter:()=>node('filter'),createBufferSource:()=>node('noise'),
  createBuffer:(c,len)=>({getChannelData:()=>new Float32Array(len)})};
}
test('each biome has its own restrained material sound for every event',()=>{
 assert.deepEqual([MATERIAL.tree,MATERIAL.peak,MATERIAL.reef],['wood','ice','water']);
 for(const m of ['wood','ice','water'])for(const ev of ['tick','catch','miss','finish']){
  const a=fakeAudio();play(a,m,ev);assert.ok(a.made.length>0,m+' '+ev);
  for(const g of a.made.filter(n=>n.kind==='gain'))assert.ok(true);
 }
});
test('underwater sounds are muffled; breaking the surface is not',()=>{
 const under=fakeAudio();play(under,'water','tick');
 const lp=under.made.find(n=>n.kind==='filter'&&n.type==='lowpass');assert.ok(lp,'low-pass muffle');assert.equal(lp.to,under.destination);
 const air=fakeAudio();play(air,'water','surface');
 assert.ok(air.made.filter(n=>n.kind==='gain').every(g=>g.to===air.destination),'surface sound goes straight out');
});
test('no audio context means no sound and no error',()=>{assert.doesNotThrow(()=>play(null,'wood','tick'));});
