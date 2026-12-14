import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../dist/campaign-data.mjs';
import {Machine} from '../dist/drive.mjs';
import {createShowcase,showcaseType,windAt,loadCosmetics,saveCosmetics,awardCosmetic,COSMETICS,frameFor,fernShot} from '../dist/showcase.mjs';
import {play} from './helpers/showbot.mjs';

const dt=1/60;
const stage=(k,i)=>campaigns[k].stages[i];
const memory=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m};};

// Hold for `hold` seconds, release, then run until pass or the first miss.
function flick(hold,route='main',crossAfter=null){
 const c=createShowcase(stage('tree',2),{route});let t=0,loadedAt=null;
 c.press();for(;t<hold;t+=dt)c.tick(dt);c.release();
 for(let i=0;i<1200&&!c.result&&!c.retries;i++){
  t+=dt;c.tick(dt);
  if(c.state==='loaded'){
   loadedAt??=t;
   const go=crossAfter==null?(Math.abs(c.theta)<.05&&Math.abs(c.omega)<.15):t-loadedAt>=crossAfter;
   if(go){c.press();c.release();}
  }
 }
 return {c,t};
}

test('each level has a different showcase',()=>{
 assert.equal(showcaseType(stage('tree',2)),'chain');assert.equal(stage('tree',2).name,'Mushroom Steps');
 assert.equal(showcaseType(stage('reef',2)),'bubble');
 assert.equal(showcaseType(stage('peak',0)),'brace');
 const ids=Object.values(campaigns).flatMap(c=>c.stages.map(showcaseType));
 assert.ok(ids.every(Boolean));assert.equal(new Set(ids).size,30);
});

test('redwood fern: soft falls short, a measured flick lands in the basket, hard sails over',()=>{
 const soft=flick(.5).c,good=flick(1.0).c,hard=flick(1.5).c;
 assert.match(soft.reason,/Too soft/);assert.equal(soft.result,null);
 assert.equal(good.result,'pass');assert.equal(good.routeTaken,'main');
 assert.match(hard.reason,/Too hard/);
});

test('redwood chain: the loaded basket drops, pulls the cord and swings the bridge up',()=>{
 const c=createShowcase(stage('tree',2));
 c.press();for(let t=0;t<1;t+=dt)c.tick(dt);c.release();
 const top=c.basketY,theta0=c.theta;const seen=new Set();let maxTheta=-9;
 for(let i=0;i<400&&c.state!=='loaded';i++){c.tick(dt);seen.add(c.state);maxTheta=Math.max(maxTheta,c.theta);}
 assert.ok(seen.has('dropping'));assert.equal(c.state,'loaded');assert.ok(c.basketY<top,'basket dropped');
 // The bridge swings up from hanging, overshoots level and swings before settling (underdamped).
 for(let i=0;i<90;i++){c.tick(dt);maxTheta=Math.max(maxTheta,c.theta);}
 assert.ok(theta0<-1.4&&maxTheta>.15,`bridge swings past level (${theta0.toFixed(2)} -> ${maxTheta.toFixed(2)})`);
});

test('redwood crossing: waiting for the bridge to settle is safe, crossing mid-swing is a gamble',()=>{
 const safe=flick(1.0);assert.equal(safe.c.result,'pass');
 const early=flick(1.0,'main',0);assert.equal(early.c.result,null);assert.match(early.c.reason,/bridge/);
 const risky=flick(1.0,'main',1.0);assert.equal(risky.c.result,'pass');
 assert.ok(risky.t<safe.t-1,`risky ${risky.t.toFixed(2)} should beat safe ${safe.t.toFixed(2)}`);
});

test('redwood miss explains itself, resets quickly and counts a retry',()=>{
 const {c}=flick(.4);assert.ok(c.reason.length>10);assert.equal(c.retries,1);
 for(let i=0;i<80;i++)c.tick(dt);
 assert.equal(c.state,'aim');assert.deepEqual(c.pos,c.frame.G);
});

test('secret hollow: chosen only before the flick, needs a more exact flick, rejoins the same exit',()=>{
 const c=createShowcase(stage('tree',2));
 assert.ok(c.canChooseRoute());assert.equal(c.setRoute('hollow'),'hollow');
 c.press();for(let t=0;t<1.05;t+=dt)c.tick(dt);c.release();
 assert.ok(!c.canChooseRoute());assert.equal(c.setRoute('main'),'hollow','route locked after committing');
 for(let i=0;i<400&&!c.result;i++)c.tick(dt);
 assert.equal(c.result,'pass');assert.equal(c.routeTaken,'hollow');
 const X=c.frame.X;assert.ok(c.pos.every((v,k)=>Math.abs(v-X[k])<1e-6),'hollow ends at the same exit');
 // Window is narrower than the basket's.
 const wins=r=>[.6,.7,.8,.9,1,1.1,1.2,1.3,1.4].filter(h=>flick(h,r).c.result==='pass').length;
 assert.ok(wins('hollow')>0&&wins('hollow')<wins('main'));
 // Pressing (holding) the fern does not commit; only the release does.
 const d=createShowcase(stage('tree',2));d.press();d.tick(dt);assert.ok(d.canChooseRoute());
});

test('the clue faces away from the default camera so only an orbit reveals it',()=>{
 const c=createShowcase(stage('tree',2)),f=frameFor(stage('tree',2));
 const n=c.geo.clueNormal,dotOut=n[0]*f.w[0]+n[2]*f.w[2];
 assert.ok(dotOut<-.5,'clue normal points away from the default view');
});

test('reef bubble: release height picks the low shelf, the high shortcut, the sand or the spines',()=>{
 const run=hold=>{const c=createShowcase(stage('reef',2));let t=0;c.press();for(;t<hold;t+=dt)c.tick(dt);c.release();
  for(let i=0;i<900&&!c.result&&!c.retries;i++){t+=dt;c.tick(dt);}return {c,t};};
 const sand=run(1),low=run(2.3),high=run(3.3),spines=run(4.5);
 assert.match(sand.c.reason,/sand/);assert.equal(sand.c.state,'rest');
 assert.equal(low.c.result,'pass');assert.equal(low.c.routeTaken,'low');
 assert.equal(high.c.result,'pass');assert.equal(high.c.routeTaken,'high');
 assert.ok(high.t<low.t-1,'the high shelf is a shortcut');
 assert.match(spines.c.reason,/spines/);
 for(const r of [low,high])assert.ok(r.c.pos.every((v,k)=>Math.abs(v-r.c.frame.X[k])<1e-6));
});

test('alpine brace: bracing through gusts crosses, letting go in a gust drops the marble, never resting cracks it',()=>{
 const run=(policy,commitAt)=>{const c=createShowcase(stage('peak',0));for(let t=0;t<commitAt;t+=dt)c.tick(dt);c.press();
  for(let i=0;i<900&&!c.result&&!c.retries;i++){const w=policy(c);if(w&&!c.down)c.press();if(!w&&c.down)c.release();c.tick(dt);}return c;};
 const smart=c=>Math.abs(c.wind)>.3,none=()=>false,all=()=>true;
 const commits=[0,1,2,3,4,5,6,7,8];
 assert.ok(commits.every(t=>run(smart,t).result==='pass'));
 assert.ok(commits.every(t=>run(none,t).result===null));
 assert.match(run(none,0).reason,/Let go in a gust/);
 const holdAll=commits.map(t=>run(all,t));
 assert.ok(holdAll.some(c=>/cracked/.test(c.reason)),'holding the whole way can crack the brace');
 // Wind is visible: it changes direction between gusts.
 assert.ok(windAt(3.2)*windAt(7.8)<0);
});

test('showcases replace only the last gate and finish the level at its marked end',()=>{
 for(const [k,i] of [['tree',2],['reef',2],['peak',0]]){
  const s=stage(k,i),r=new Machine(s);r.press();
  let sawShow=false;
  for(let n=0;n<4000&&r.mode!=='won';n++){
   if(r.showActive){sawShow=true;assert.equal(r.segment,s.gates.length-1);}
   play(r);r.tick(.025);assert.notEqual(r.mode,'fall');
  }
  assert.ok(sawShow,s.id);assert.equal(r.mode,'won',s.id);assert.deepEqual(r.pos,s.end);
 }
});

test('machine routes input to the showcase and a hollow win is reported on the machine',()=>{
 const s=stage('tree',2),r=new Machine(s);r.segment=s.gates.length-1;r.mode='gate';
 assert.ok(r.showActive);assert.equal(r.setRoute('hollow'),'hollow');
 r.press();for(let t=0;t<1.05;t+=dt)r.tick(dt);r.release();
 for(let i=0;i<600&&r.mode!=='won';i++)r.tick(dt);
 assert.equal(r.routeTaken,'hollow');
 // A two-finger orbit cancel never flicks the fern.
 const q=new Machine(s);q.segment=s.gates.length-1;q.mode='gate';q.showActive;
 q.press();for(let t=0;t<1;t+=dt)q.tick(dt);q.release(true);
 for(let i=0;i<30;i++)q.tick(dt);assert.equal(q.show.state,'aim');
});

test('cosmetic: awarded once, equipped, persisted locally and survives a reload',()=>{
 const st=memory();
 const c=loadCosmetics(st);assert.deepEqual(c.unlocked,[]);assert.equal(c.equipped,null);
 assert.ok(COSMETICS.heartwood);
 assert.equal(awardCosmetic(c,'heartwood'),true);assert.equal(awardCosmetic(c,'heartwood'),false);
 assert.equal(awardCosmetic(c,'bogus'),false);
 saveCosmetics(c,st);const back=loadCosmetics(st);
 assert.deepEqual(back.unlocked,['heartwood']);assert.equal(back.equipped,'heartwood');
 back.equipped=null;saveCosmetics(back,st);assert.equal(loadCosmetics(st).equipped,null);
 st.setItem('wilderroll-cosmetics-1','{"unlocked":["heartwood","fake"],"equipped":"fake"}');
 assert.deepEqual(loadCosmetics(st),{unlocked:['heartwood'],equipped:null,secretSeen:false});
 st.setItem('wilderroll-cosmetics-1','not json');assert.deepEqual(loadCosmetics(st).unlocked,[]);
});

test('fern aim guide matches actual catches and misses on both routes',()=>{
 for(const route of ['main','hollow'])for(const hold of [.50,.78,.91,1,1.05,1.19,1.55]){
  const c=createShowcase(stage('tree',2),{route});
  c.press();for(let t=0;t<hold;t+=dt)c.tick(dt);
  const aim=fernShot(c.geo,c.bend,route),target=route==='hollow'?c.geo.hollowIn:[...c.geo.basket,0];
  const point=aim.at(aim.flight);
  assert.ok(Math.abs(point[0]-target[0])<1e-8&&Math.abs(point[2]-target[2])<1e-8);
  c.release();
  for(let i=0;i<180&&c.state==='flight';i++)c.tick(dt);
  assert.equal(['basket','hollow'].includes(c.state),aim.verdict==='in',route+' '+hold);
  if(aim.verdict!=='in')assert.match(c.reason,aim.verdict==='short'?/Too soft/:/Too hard/);
 }
});
