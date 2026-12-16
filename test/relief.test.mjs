import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {campaigns} from '../dist/campaign-data.mjs';
import {sculpt,massifMesh,benchMeshes} from '../dist/relief.mjs';
import {spine} from '../dist/terrain.mjs';
import {buildBiome} from '../dist/campaign-scene.mjs';

for(const key of ['peak','reef']){
 const F=sculpt(key,campaigns[key]);
 test(key+' relief is built once and cached',()=>{
  assert.equal(sculpt(key,campaigns[key]),F);
  assert.ok(F.R.every(Number.isFinite));
 });
 test(key+' relief is one continuous outward-facing surface',()=>{
  const m=massifMesh(F,new T.MeshBasicMaterial()),P=m.geometry.attributes.position,N=m.geometry.attributes.normal;
  let out=0,n=0;
  for(let i=0;i<P.count;i+=17){
   const [cx,cz]=spine(key,P.getY(i)),dx=P.getX(i)-cx,dz=P.getZ(i)-cz,l=Math.hypot(dx,dz);
   if(l<1)continue;const v=(N.getX(i)*dx+N.getZ(i)*dz)/l;assert.ok(Number.isFinite(v));out+=v;n++;
  }
  assert.ok(out/n>.5,'normals face outward: '+(out/n));
 });
 test(key+' every level has a shelf under its rails, and the surface stays behind them',()=>{
  const shelves=benchMeshes(F,new T.MeshBasicMaterial());
  assert.equal(new Set(shelves.map(m=>m.name)).size,10);
  for(const q of F.samples)if(q.bench)for(const dy of [2,12,24])assert.ok(F.rAt(q.th,q.y+dy)<q.r-2,'surface in front of the rail at '+q.p.map(Math.round));
 });
 test(key+' has no stacked slab ledges left',()=>{
  const names=[];buildBiome(key).S.traverse(o=>o.name&&names.push(o.name));
  assert.ok(!names.some(n=>/^(ledges|ledge caps|coral shelves) /.test(n)),'slab supports are gone');
  assert.ok(names.includes(key==='peak'?'Alpine massif':'Coral pinnacle'));
 });
}
