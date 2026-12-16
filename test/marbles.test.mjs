import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../dist/campaign-data.mjs';
import {MARBLES,MARBLE_ORDER,BIOME_MARBLE} from '../dist/marbles.mjs';
import {SECRETS,secretPlaces,earnsSecret,secretFor} from '../dist/secrets.mjs';
import {COSMETICS,loadCosmetics,awardCosmetic} from '../dist/showcase.mjs';
import {DEFAULTS} from '../dist/settings.mjs';

const stage=id=>Object.values(campaigns).flatMap(c=>c.stages).find(s=>s.id===id);

test('the collection lists every marble once, and all but the classic must be earned',()=>{
 assert.deepEqual([...MARBLE_ORDER].sort(),Object.keys(MARBLES).sort());
 assert.deepEqual(Object.keys(COSMETICS).sort(),MARBLE_ORDER.filter(id=>id!=='classic').sort());
 for(const id of MARBLE_ORDER)assert.ok(MARBLES[id].name&&MARBLES[id].how&&MARBLES[id].css);
 for(const k of Object.keys(campaigns))assert.ok(COSMETICS[BIOME_MARBLE[k]]);
});

test('each biome hides exactly one marble',()=>{
 const biomes=Object.values(SECRETS).map(x=>stage(x.stage).key).sort();
 assert.deepEqual(biomes,['peak','reef','tree']);
 assert.deepEqual(Object.values(SECRETS).map(x=>x.mode).sort(),['both','look','nerve']);
});

test('hidden marbles sit in finite places, and nerve prizes hang over a shortcut leap',()=>{
 for(const x of Object.values(SECRETS)){
  const s=stage(x.stage),place=secretPlaces(s);
  assert.ok(place.prize.every(Number.isFinite));
  if(x.mode!=='nerve')assert.ok(place.spot.every(Number.isFinite));
  if(x.mode!=='look'){assert.ok(s.gates[place.gate].shortcut,'the leap passes through the prize');assert.ok(place.prize[1]>s.paths[place.gate].at(-1)[1]);}
 }
});

test('what earns each hidden marble',()=>{
 const won=(leaps)=>({mode:'won',leaps});
 const tree=stage(SECRETS.acorn.stage),peak=stage(SECRETS.glacier.stage),reef=stage(SECRETS.moonpearl.stage);
 const pj=peak.gates.findIndex(g=>g.shortcut),rj=reef.gates.findIndex(g=>g.shortcut);
 assert.equal(earnsSecret(tree,won([]),false),null,'look: must be spotted');
 assert.equal(earnsSecret(tree,won([]),true),'acorn');
 assert.equal(earnsSecret(tree,{mode:'travel',leaps:[]},true),null,'only on a clear');
 assert.equal(earnsSecret(peak,won([]),true),null,'nerve: must take the shortcut');
 assert.equal(earnsSecret(peak,won([pj]),false),'glacier');
 assert.equal(earnsSecret(reef,won([rj]),false),null,'both: spot first');
 assert.equal(earnsSecret(reef,won([]),true),null,'both: then leap');
 assert.equal(earnsSecret(reef,won([rj]),true),'moonpearl');
 assert.equal(secretFor('tree-1'),null);
});

test('awarding a marble equips it once and the ghost is on by default',()=>{
 const c=loadCosmetics({getItem:()=>null});
 assert.ok(awardCosmetic(c,'glacier'));assert.equal(c.equipped,'glacier');assert.ok(!awardCosmetic(c,'glacier'));
 assert.equal(DEFAULTS.ghost,true);
});
